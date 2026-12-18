import { useId, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, BadgeCheck, CarFront, ChevronRight, FileText, FileX, IdCard, ShieldCheck, type LucideIcon } from "lucide-react";
import { useReviewRiderDocument } from "@/api/hooks";
import type { Rider, RiderDocument, RiderDocumentType } from "@/api/types";
import { DocumentsBadge, ExpiryBadge } from "@/components/badges";
import { Notice } from "@/components/drawer-parts";
import { Button, Card, CardFooter, CardHeader, Code, DetailRow, Field, Modal, Textarea } from "@/components/ui";
import { translate, useI18n } from "@/i18n/context";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { daysLeft, DOC_TYPES, EXPIRY_WARNING_DAYS, expiryState } from "@/lib/rider-docs";

const DOC_ICON: Record<RiderDocumentType, LucideIcon> = { licence: FileText, "emirates-id": IdCard, registration: CarFront, insurance: ShieldCheck };

/**
 * Rider documents: number, expiry and review state per document, a viewer, and per-document approve / reject.
 * `canReview` comes from the role (riders.documents); the overall approve / reject stays in the page header.
 */
export function RiderDocumentsCard({ rider: r, canReview, onApproveAll, onRejectAll }: { rider: Rider; canReview: boolean; onApproveAll: () => void; onRejectAll: () => void }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const sep = lang === "ar" ? "، " : ", ";
  const [now] = useState(() => Date.now());
  const [viewing, setViewing] = useState<RiderDocumentType | null>(null);
  const docs = DOC_TYPES.map((type) => r.docs.find((d) => d.type === type)).filter((d): d is RiderDocument => !!d);
  const expired = docs.filter((d) => expiryState(d.expiresAt, now) === "expired");
  const expiring = docs.filter((d) => expiryState(d.expiresAt, now) === "expiring");
  const current = docs.find((d) => d.type === viewing);

  return (
    <Card>
      <CardHeader title={t("riders.documentsTitle")} subtitle={t("riders.documentsSubtitleView")} />
      <div className="flex flex-col gap-2 px-4 pt-4">
        {expired.length > 0 && (
          <Notice tone="danger" icon={AlertTriangle}>
            {t("riders.docsExpiredNotice", { docs: expired.map((d) => label(t, "docType", d.type)).join(sep) })}
          </Notice>
        )}
        {expiring.length > 0 && (
          <Notice tone="warning" icon={AlertTriangle}>
            {t("riders.docsExpiringNotice", { docs: expiring.map((d) => label(t, "docType", d.type)).join(sep), days: EXPIRY_WARNING_DAYS })}
          </Notice>
        )}
      </div>
      {docs.length === 0 ? (
        <p className="px-5 py-6 text-center text-[13px] text-ink-3">{t("riders.docsNone")}</p>
      ) : (
        <ul className="flex flex-col gap-1 p-3">
          {docs.map((d) => {
            const Icon = DOC_ICON[d.type];
            const state = expiryState(d.expiresAt, now);
            return (
              <li key={d.type}>
                <button
                  type="button"
                  onClick={() => setViewing(d.type)}
                  className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-start transition-colors hover:bg-subtle"
                  aria-label={t("riders.docOpen", { doc: label(t, "docType", d.type) })}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-subtle text-ink-2 ring-1 ring-line ring-inset group-hover:bg-surface">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-ink">{label(t, "docType", d.type)}</span>
                    <span className="block truncate text-xs text-ink-3">
                      {state === "valid" ? t("riders.docExpires", { date: f.date(d.expiresAt) }) : <ExpiryLine state={state} days={daysLeft(d.expiresAt, now)} />}
                    </span>
                  </span>
                  <DocumentsBadge status={d.status} size="sm" />
                  <ChevronRight className="size-4 shrink-0 text-ink-3 rtl:rotate-180" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {canReview && r.documents === "pending" && (
        <CardFooter className="justify-end">
          <Button variant="danger-soft" size="sm" onClick={onRejectAll}>
            {t("riders.rejectDocs")}
          </Button>
          <Button size="sm" icon={<BadgeCheck />} onClick={onApproveAll}>
            {t("riders.approveDocs")}
          </Button>
        </CardFooter>
      )}

      {current && <DocumentViewer rider={r} doc={current} now={now} canReview={canReview} onClose={() => setViewing(null)} />}
    </Card>
  );
}

function ExpiryLine({ state, days }: { state: "expired" | "expiring"; days: number }) {
  const { t } = useI18n();
  return <span className={state === "expired" ? "font-medium text-danger" : "font-medium text-warning"}>{state === "expired" ? t("riders.expiredAgo", { n: Math.abs(days) }) : t("riders.expiresIn", { n: days })}</span>;
}

function DocumentViewer({ rider, doc, now, canReview, onClose }: { rider: Rider; doc: RiderDocument; now: number; canReview: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const id = useId();
  const review = useReviewRiderDocument();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const state = expiryState(doc.expiresAt, now);
  const docName = label(t, "docType", doc.type);
  const reasonErr = touched && reason.trim().length < 3 ? t("riders.rejectReasonRequired") : undefined;

  const decide = (approve: boolean) => {
    if (!approve) {
      setTouched(true);
      if (reason.trim().length < 3) return;
    }
    review.mutate(
      { id: rider.id, type: doc.type, approve, reason: approve ? undefined : reason.trim() },
      {
        onSuccess: () => {
          toast.success(t(approve ? "riders.toastDocApproved" : "riders.toastDocRejected", { doc: docName, name: rider.name }));
          onClose();
        },
        onError: (e) => toast.error(e.message || t("riders.toastError")),
      },
    );
  };

  return (
    <Modal
      open
      size="lg"
      onClose={() => !review.isPending && onClose()}
      title={docName}
      description={rider.name}
      footer={
        canReview ? (
          rejecting ? (
            <>
              <Button variant="secondary" onClick={() => setRejecting(false)} disabled={review.isPending}>
                {t("common.back")}
              </Button>
              <Button variant="danger" icon={<FileX />} onClick={() => decide(false)} loading={review.isPending}>
                {t("riders.rejectDoc")}
              </Button>
            </>
          ) : (
            <>
              {doc.status !== "rejected" && (
                <Button variant="danger-soft" icon={<FileX />} onClick={() => setRejecting(true)}>
                  {t("riders.rejectDoc")}
                </Button>
              )}
              {doc.status !== "approved" && (
                <Button icon={<BadgeCheck />} onClick={() => decide(true)} loading={review.isPending}>
                  {t("riders.approveDoc")}
                </Button>
              )}
              {doc.status === "approved" && (
                <Button variant="secondary" onClick={onClose}>
                  {t("common.close")}
                </Button>
              )}
            </>
          )
        ) : (
          <Button variant="secondary" onClick={onClose}>
            {t("common.close")}
          </Button>
        )
      }
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <DocumentImage rider={rider} doc={doc} />
          <p className="mt-2 text-center text-[11px] text-ink-3">{t("riders.docPlaceholderNote")}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          {state !== "valid" && <ExpiryBadge state={state} days={daysLeft(doc.expiresAt, now)} />}
          <dl className="divide-y divide-line">
            <DetailRow label={t("riders.docNumber")}>
              <Code className="text-[13px]">{doc.number}</Code>
            </DetailRow>
            <DetailRow label={t("riders.docExpiry")}>
              <span className={state === "expired" ? "text-danger" : state === "expiring" ? "text-warning" : undefined}>{f.date(doc.expiresAt)}</span>
            </DetailRow>
            <DetailRow label={t("riders.docUploaded")}>{f.date(doc.uploadedAt)}</DetailRow>
            <DetailRow label={t("common.status")}>
              <DocumentsBadge status={doc.status} size="sm" />
            </DetailRow>
          </dl>
          {doc.status === "rejected" && doc.rejectReason && (
            <Notice tone="danger" icon={FileX}>
              {t("riders.rejectedBecause", { reason: doc.rejectReason })}
            </Notice>
          )}
          {rejecting && (
            <Field label={t("riders.rejectReason")} htmlFor={`${id}-reason`} error={reasonErr} hint={t("riders.rejectReasonHint")}>
              <Textarea
                id={`${id}-reason`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                invalid={!!reasonErr}
                maxLength={200}
                autoFocus
                placeholder={t("riders.rejectReasonPlaceholder")}
                className="min-h-20"
              />
            </Field>
          )}
        </div>
      </div>
    </Modal>
  );
}

/**
 * Inline-SVG stand-in for the uploaded scan (no files in the demo). Bilingual like the real UAE cards,
 * so it reads the same in both app languages. Replace with the real image URL once uploads exist.
 */
function DocumentImage({ rider, doc }: { rider: Rider; doc: RiderDocument }) {
  const en = translate("en", `enums.docType.${doc.type}`);
  const ar = translate("ar", `enums.docType.${doc.type}`);
  const W = 340;
  const H = 214;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${en} · ${doc.number}`} className="h-auto w-full rounded-xl shadow-card ring-1 ring-line" direction="ltr">
      <defs>
        <linearGradient id={`doc-band-${doc.type}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#12a8e0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} rx="14" className="fill-surface" />
      <rect width={W} height="44" rx="14" fill={`url(#doc-band-${doc.type})`} />
      <rect y="30" width={W} height="14" fill={`url(#doc-band-${doc.type})`} />
      <text x="16" y="27" fill="#fff" fontSize="13" fontWeight="600">
        {en}
      </text>
      <text x={W - 16} y="27" fill="#fff" fontSize="13" fontWeight="600" direction="rtl" textAnchor="start">
        {ar}
      </text>
      {/* Photo */}
      <rect x="16" y="60" width="76" height="96" rx="8" className="fill-subtle stroke-line" />
      <circle cx="54" cy="96" r="16" className="fill-line-strong" />
      <path d="M28 150c3-20 15-30 26-30s23 10 26 30z" className="fill-line-strong" />
      {/* Fields */}
      <text x="108" y="74" fontSize="9" className="fill-ink-3">
        NAME
      </text>
      <text x="108" y="89" fontSize="13" fontWeight="600" className="fill-ink">
        {rider.name}
      </text>
      <text x="108" y="110" fontSize="9" className="fill-ink-3">
        NO.
      </text>
      <text x="108" y="125" fontSize="13" fontWeight="600" className="fill-ink" fontFamily="ui-monospace, monospace">
        {doc.number}
      </text>
      <text x="108" y="146" fontSize="9" className="fill-ink-3">
        EXPIRY
      </text>
      <text x="108" y="161" fontSize="13" fontWeight="600" className="fill-ink" fontFamily="ui-monospace, monospace">
        {doc.expiresAt.slice(0, 10)}
      </text>
      <rect x="16" y="176" width={W - 32} height="6" rx="3" className="fill-muted" />
      <rect x="16" y="188" width={(W - 32) * 0.6} height="6" rx="3" className="fill-muted" />
      <text x={W - 20} y={H - 46} fontSize="28" fontWeight="700" textAnchor="end" className="fill-ink-3" opacity="0.18" transform={`rotate(-14 ${W - 90} ${H - 56})`}>
        SAMPLE
      </text>
    </svg>
  );
}
