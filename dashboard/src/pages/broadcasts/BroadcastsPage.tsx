import { useId, useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, Bike, CalendarClock, CheckCircle2, Crown, MapPin, Megaphone, Radio, Send, Store, Users, type LucideIcon } from "lucide-react";
import { useBroadcastAudience, useBroadcasts, useCancelBroadcast, useSendBroadcast, useZones } from "@/api/hooks";
import type { Broadcast, BroadcastAudience, BroadcastStatus, Lang } from "@/api/types";
import { Badge, Button, Card, CardHeader, ConfirmDialog, DataTable, EmptyState, ErrorState, Field, Input, PageHeader, SegmentedControl, Select, Textarea, type Column } from "@/components/ui";
import { translate, useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, type Tone } from "@/lib/labels";
import { useCan } from "@/lib/permissions";

/*
 * Broadcast notifications (push) to customers, riders or partner stores.
 * Today `sendBroadcast` in src/api/mock.ts only records the message. When the backend exists, that endpoint hands
 * the message to the push service (Expo push / FCM / APNs), now or at `scheduledFor`, in each device's language.
 */

const AUDIENCES: { value: BroadcastAudience; icon: LucideIcon }[] = [
  { value: "all-customers", icon: Users },
  { value: "gold-customers", icon: Crown },
  { value: "zone-customers", icon: MapPin },
  { value: "all-riders", icon: Bike },
  { value: "online-riders", icon: Radio },
  { value: "stores", icon: Store },
];
const TITLE_MAX = 50;
const BODY_MAX = 180;
const STATUS: Record<BroadcastStatus, [Tone, LucideIcon]> = { sent: ["success", CheckCircle2], scheduled: ["info", CalendarClock], cancelled: ["neutral", Ban] };

const pad = (n: number) => String(n).padStart(2, "0");
/** Whether a datetime-local value is at least `ms` from now (read in event handlers only). */
const isLaterThan = (local: string, ms: number) => Date.parse(local) > Date.now() + ms;
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

type Draft = { titleEn: string; titleAr: string; bodyEn: string; bodyAr: string };
const EMPTY: Draft = { titleEn: "", titleAr: "", bodyEn: "", bodyAr: "" };

export default function BroadcastsPage() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const canSend = useCan()("broadcasts.send");
  const history = useBroadcasts();
  const zones = useZones();
  const send = useSendBroadcast();
  const cancel = useCancelBroadcast();

  const [audience, setAudience] = useState<BroadcastAudience>("all-customers");
  const [zoneId, setZoneId] = useState("");
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [scheduleAt, setScheduleAt] = useState(() => toLocalInput(new Date(Date.now() + 24 * 3_600_000)));
  const [minSchedule] = useState(() => toLocalInput(new Date()));
  const [previewLang, setPreviewLang] = useState<Lang>(lang);
  const [submitted, setSubmitted] = useState(false);
  // Checked on submit (the clock isn't read during render).
  const [whenTooSoon, setWhenTooSoon] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState<Broadcast | null>(null);

  const size = useBroadcastAudience(audience, audience === "zone-customers" ? zoneId || undefined : undefined);
  const activeZones = useMemo(() => (zones.data ?? []).filter((z) => z.active).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang)), [zones.data, lang]);
  const zoneName = (zid?: string) => (zid ? (zones.data?.find((z) => z.id === zid)?.name[lang] ?? "") : "");

  const errors: Partial<Record<keyof Draft | "zone" | "when", string>> = {};
  if (!draft.titleEn.trim()) errors.titleEn = t("broadcasts.errTitle");
  if (!draft.titleAr.trim()) errors.titleAr = t("broadcasts.errTitle");
  if (!draft.bodyEn.trim()) errors.bodyEn = t("broadcasts.errBody");
  if (!draft.bodyAr.trim()) errors.bodyAr = t("broadcasts.errBody");
  if (audience === "zone-customers" && !zoneId) errors.zone = t("broadcasts.errZone");
  if (when === "later" && (whenTooSoon || !scheduleAt)) errors.when = t("broadcasts.errWhen");
  const err = (k: keyof typeof errors) => (submitted ? errors[k] : undefined);
  const set = (k: keyof Draft) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));

  const review = () => {
    setSubmitted(true);
    const tooSoon = when === "later" && !isLaterThan(scheduleAt, 5 * 60_000);
    setWhenTooSoon(tooSoon);
    const textErrors = (["titleEn", "titleAr", "bodyEn", "bodyAr"] as const).some((k) => errors[k]);
    if (Object.keys(errors).length || tooSoon) {
      toast.error(textErrors ? t("broadcasts.fixErrors") : (errors.zone ?? t("broadcasts.errWhen")));
      return;
    }
    setConfirming(true);
  };

  const doSend = () =>
    send.mutate(
      {
        title: { en: draft.titleEn, ar: draft.titleAr },
        body: { en: draft.bodyEn, ar: draft.bodyAr },
        audience,
        zoneId: audience === "zone-customers" ? zoneId : undefined,
        scheduledFor: when === "later" ? new Date(scheduleAt).toISOString() : undefined,
      },
      {
        onSuccess: (b) => {
          toast.success(b.status === "scheduled" ? t("broadcasts.toastScheduled", { time: f.dateTime(b.scheduledFor!) }) : t("broadcasts.toastSent", { n: f.number(b.audienceSize) }));
          setConfirming(false);
          setDraft(EMPTY);
          setSubmitted(false);
          setWhen("now");
        },
        onError: (e) => toast.error(e.message || t("broadcasts.toastFailed")),
      },
    );

  const doCancel = () => {
    if (!cancelling) return;
    cancel.mutate(cancelling.id, {
      onSuccess: () => {
        toast.success(t("broadcasts.toastCancelled"));
        setCancelling(null);
      },
      onError: (e) => toast.error(e.message || t("broadcasts.toastFailed")),
    });
  };

  const audienceText = (a: BroadcastAudience, zid?: string) => (a === "zone-customers" && zid ? t("broadcasts.zoneAudience", { zone: zoneName(zid) }) : label(t, "broadcastAudience", a));

  const columns: Column<Broadcast>[] = [
    {
      key: "message",
      header: t("broadcasts.colMessage"),
      cell: (b) => (
        <div className="max-w-md min-w-0">
          <p className="truncate text-[13px] font-medium text-ink">{b.title[lang]}</p>
          <p className="truncate text-xs text-ink-3">{b.body[lang]}</p>
          <p className="mt-1 text-xs text-ink-3 md:hidden">{audienceText(b.audience, b.zoneId)}</p>
        </div>
      ),
    },
    {
      key: "audience",
      header: t("broadcasts.colAudience"),
      showFrom: "md",
      cell: (b) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] text-ink-2">{audienceText(b.audience, b.zoneId)}</p>
          <p className="tabular text-xs text-ink-3">{t("broadcasts.people", { n: f.number(b.audienceSize) })}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: t("common.status"),
      cell: (b) => {
        const [tone, icon] = STATUS[b.status];
        return (
          <Badge tone={tone} icon={icon} size="sm">
            {label(t, "broadcastStatus", b.status)}
          </Badge>
        );
      },
    },
    {
      key: "time",
      header: t("broadcasts.colTime"),
      showFrom: "sm",
      cell: (b) => {
        const at = b.sentAt ?? b.scheduledFor ?? b.createdAt;
        return (
          <div className="text-[13px] whitespace-nowrap">
            <time dateTime={at} title={f.fullDateTime(at)} className="tabular text-ink-2">
              {f.dateTime(at)}
            </time>
            <p className="text-xs text-ink-3">{b.createdBy}</p>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      width: "1%",
      cell: (b) =>
        canSend && b.status === "scheduled" ? (
          <Button size="xs" variant="ghost" icon={<Ban />} onClick={() => setCancelling(b)} aria-label={t("broadcasts.cancelFor", { title: b.title[lang] })}>
            <span className="hidden sm:inline">{t("common.cancel")}</span>
          </Button>
        ) : null,
    },
  ];

  const previewTitle = previewLang === "en" ? draft.titleEn : draft.titleAr;
  const previewBody = previewLang === "en" ? draft.bodyEn : draft.bodyAr;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader className="mb-0" title={t("broadcasts.title")} subtitle={t("broadcasts.subtitle")} />

      {canSend && (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card>
            <CardHeader icon={<Megaphone />} title={t("broadcasts.composeTitle")} subtitle={t("broadcasts.composeSubtitle")} />
            <div className="flex flex-col gap-6 p-5">
              {/* Audience */}
              <fieldset>
                <legend className="mb-2.5 text-[13px] font-medium text-ink">{t("broadcasts.audience")}</legend>
                <div role="radiogroup" aria-label={t("broadcasts.audience")} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {AUDIENCES.map(({ value, icon: Icon }) => {
                    const active = audience === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setAudience(value)}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border p-3 text-start transition-[background-color,border-color,box-shadow]",
                          active ? "border-brand bg-brand-soft/60 ring-4 ring-brand/10" : "border-line hover:border-line-strong hover:bg-subtle",
                        )}
                      >
                        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", active ? "bg-surface text-brand" : "bg-subtle text-ink-2")}>
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 text-[13px] font-medium text-ink">{label(t, "broadcastAudience", value)}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                  {audience === "zone-customers" && (
                    <Field className="sm:w-64" label={t("common.zone")} htmlFor={id("zone")} error={err("zone")}>
                      <Select
                        id={id("zone")}
                        value={zoneId}
                        onChange={(e) => setZoneId(e.target.value)}
                        options={[{ value: "", label: t("broadcasts.pickZone") }, ...activeZones.map((z) => ({ value: z.id, label: z.name[lang] }))]}
                      />
                    </Field>
                  )}
                  <p className="inline-flex items-center gap-2 rounded-xl bg-subtle px-3 py-2 text-[13px] text-ink-2" aria-live="polite">
                    <Users className="size-4 text-ink-3" aria-hidden />
                    {size.data == null || (audience === "zone-customers" && !zoneId) ? t("broadcasts.reachUnknown") : t("broadcasts.reach", { n: f.number(size.data) })}
                  </p>
                </div>
              </fieldset>

              {/* Message */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <MessageFields
                  langLabel={t("broadcasts.english")}
                  dir="ltr"
                  ids={[id("ten"), id("ben")]}
                  title={draft.titleEn}
                  body={draft.bodyEn}
                  onTitle={set("titleEn")}
                  onBody={set("bodyEn")}
                  titleErr={err("titleEn")}
                  bodyErr={err("bodyEn")}
                  onFocus={() => setPreviewLang("en")}
                />
                <MessageFields
                  langLabel={t("broadcasts.arabic")}
                  dir="rtl"
                  ids={[id("tar"), id("bar")]}
                  title={draft.titleAr}
                  body={draft.bodyAr}
                  onTitle={set("titleAr")}
                  onBody={set("bodyAr")}
                  titleErr={err("titleAr")}
                  bodyErr={err("bodyAr")}
                  onFocus={() => setPreviewLang("ar")}
                />
              </div>

              {/* When */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <Field label={t("broadcasts.when")}>
                  <SegmentedControl<"now" | "later">
                    ariaLabel={t("broadcasts.when")}
                    value={when}
                    onChange={setWhen}
                    options={[
                      { value: "now", label: t("broadcasts.sendNow"), icon: <Send /> },
                      { value: "later", label: t("broadcasts.schedule"), icon: <CalendarClock /> },
                    ]}
                  />
                </Field>
                {when === "later" && (
                  <Field className="sm:w-64" label={t("broadcasts.scheduleAt")} htmlFor={id("when")} error={err("when")}>
                    <Input
                      id={id("when")}
                      type="datetime-local"
                      value={scheduleAt}
                      min={minSchedule}
                      onChange={(e) => {
                        setScheduleAt(e.target.value);
                        setWhenTooSoon(false);
                      }}
                      invalid={!!err("when")}
                    />
                  </Field>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 rounded-b-2xl border-t border-line bg-subtle/50 px-5 py-4">
              <p className="me-auto text-xs text-ink-3">{t("broadcasts.pushNote")}</p>
              <Button icon={when === "now" ? <Send /> : <CalendarClock />} onClick={review}>
                {when === "now" ? t("broadcasts.reviewSend") : t("broadcasts.reviewSchedule")}
              </Button>
            </div>
          </Card>

          {/* Phone preview */}
          <Card className="xl:sticky xl:top-20">
            <CardHeader
              title={t("broadcasts.preview")}
              actions={
                <SegmentedControl<Lang>
                  size="sm"
                  ariaLabel={t("broadcasts.previewLanguage")}
                  value={previewLang}
                  onChange={setPreviewLang}
                  options={[
                    { value: "en", label: "EN" },
                    { value: "ar", label: "ع" },
                  ]}
                />
              }
            />
            <div className="p-5">
              <PhonePreview lang={previewLang} title={previewTitle} body={previewBody} />
            </div>
          </Card>
        </div>
      )}

      {/* History */}
      <Card>
        <CardHeader title={t("broadcasts.historyTitle")} subtitle={t("broadcasts.historySubtitle")} />
        {history.isError ? (
          <ErrorState className="mt-4 border-t border-line" onRetry={() => history.refetch()} />
        ) : (
          <DataTable
            className="mt-4 rounded-b-2xl border-t border-line"
            columns={columns}
            rows={history.data}
            rowKey={(b) => b.id}
            loading={history.isLoading}
            skeletonRows={4}
            empty={<EmptyState icon={<Megaphone />} title={t("broadcasts.emptyTitle")} body={t("broadcasts.emptyBody")} />}
          />
        )}
      </Card>

      <ConfirmDialog
        open={confirming}
        onClose={() => !send.isPending && setConfirming(false)}
        onConfirm={doSend}
        loading={send.isPending}
        title={when === "now" ? t("broadcasts.confirmSendTitle") : t("broadcasts.confirmScheduleTitle")}
        description={
          when === "now"
            ? t("broadcasts.confirmSendBody", { n: f.number(size.data ?? 0), audience: audienceText(audience, zoneId) })
            : t("broadcasts.confirmScheduleBody", { n: f.number(size.data ?? 0), audience: audienceText(audience, zoneId), time: f.fullDateTime(scheduleAt) })
        }
        confirmLabel={when === "now" ? t("broadcasts.sendNow") : t("broadcasts.schedule")}
      />
      <ConfirmDialog
        open={!!cancelling}
        onClose={() => !cancel.isPending && setCancelling(null)}
        onConfirm={doCancel}
        loading={cancel.isPending}
        danger
        title={t("broadcasts.cancelTitle")}
        description={cancelling ? t("broadcasts.cancelBody", { title: cancelling.title[lang] }) : ""}
        confirmLabel={t("broadcasts.cancelConfirm")}
      />
    </div>
  );
}

function MessageFields({
  langLabel,
  dir,
  ids,
  title,
  body,
  onTitle,
  onBody,
  titleErr,
  bodyErr,
  onFocus,
}: {
  langLabel: string;
  dir: "ltr" | "rtl";
  ids: [string, string];
  title: string;
  body: string;
  onTitle: (v: string) => void;
  onBody: (v: string) => void;
  titleErr?: string;
  bodyErr?: string;
  onFocus: () => void;
}) {
  const { t } = useI18n();
  const f = useFormat();
  const counter = (n: number, max: number) => (
    <span className={cn("tabular", n >= max && "text-warning")}>
      {f.number(n)}/{f.number(max)}
    </span>
  );
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line p-4" onFocus={onFocus}>
      <p className="text-xs font-semibold tracking-wide text-ink-3 uppercase">{langLabel}</p>
      <Field label={t("broadcasts.fieldTitle")} htmlFor={ids[0]} error={titleErr} hint={counter(title.length, TITLE_MAX)}>
        <Input id={ids[0]} dir={dir} lang={dir === "rtl" ? "ar" : "en"} className="text-start" value={title} maxLength={TITLE_MAX} onChange={(e) => onTitle(e.target.value)} invalid={!!titleErr} />
      </Field>
      <Field label={t("broadcasts.fieldBody")} htmlFor={ids[1]} error={bodyErr} hint={counter(body.length, BODY_MAX)}>
        <Textarea id={ids[1]} dir={dir} lang={dir === "rtl" ? "ar" : "en"} className="min-h-24 text-start" value={body} maxLength={BODY_MAX} onChange={(e) => onBody(e.target.value)} invalid={!!bodyErr} />
      </Field>
    </div>
  );
}

/** Lock-screen style preview of the push notification, in the chosen language. */
function PhonePreview({ lang, title, body }: { lang: Lang; title: string; body: string }) {
  // The phone speaks the preview language, not the console's.
  const tp = (key: string) => translate(lang, key);
  const dir = lang === "ar" ? "rtl" : "ltr";
  const [now] = useState(() => new Date());
  const clock = `${now.getHours()}:${pad(now.getMinutes())}`;
  const day = new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-AE", { weekday: "long", day: "numeric", month: "long" }).format(now);
  return (
    <div className="mx-auto w-full max-w-[260px]">
      <div className="relative aspect-[9/18.5] overflow-hidden rounded-[36px] border-[7px] border-ink bg-[#140b34] shadow-pop dark:border-black">
        <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_10%_0%,rgba(162,31,224,0.6),transparent_60%),radial-gradient(80%_60%_at_100%_100%,rgba(18,168,224,0.5),transparent_60%)]" />
        <div className="absolute inset-x-0 top-2 mx-auto h-5 w-20 rounded-full bg-black" aria-hidden />
        <div className="relative flex h-full flex-col items-center px-3 pt-12 text-white" dir="ltr">
          <p className="text-[11px] font-medium text-white/70" dir={dir}>
            {day}
          </p>
          <p className="tabular text-5xl font-light tracking-tight">{clock}</p>
          <div dir={dir} lang={lang} className="mt-8 w-full rounded-2xl bg-white/85 p-3 text-start text-[#17132e] shadow-lg backdrop-blur">
            <div className="flex items-center gap-2">
              <img src="/logo-mark.png" alt="" className="size-5 rounded-md bg-white object-contain p-0.5" />
              <span className="text-[11px] font-semibold tracking-wide" dir="ltr">
                APEX AORA
              </span>
              <span className="ms-auto text-[10px] text-[#5b5875]">{tp("broadcasts.previewNow")}</span>
            </div>
            <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug font-semibold">{title || tp("broadcasts.previewTitlePlaceholder")}</p>
            <p className="mt-0.5 line-clamp-4 text-[12px] leading-snug text-[#3d3a57]">{body || tp("broadcasts.previewBodyPlaceholder")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
