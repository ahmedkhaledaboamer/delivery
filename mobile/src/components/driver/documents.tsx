import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { DirIcon, Text, TextField } from "@/components/ui";
import { PhotoUpload } from "@/components/auth";
import type { DocumentsStatus, DriverDocuments, DriverDocumentsInput } from "@/api/types";
import { colors } from "@/constants/theme";
import { useT, type TFunction } from "@/i18n";

type IconName = keyof typeof Ionicons.glyphMap;

/** Warn about a document this many days before it expires. */
export const EXPIRY_WARNING_DAYS = 30;

/** What the rider types in the documents form. Dates are typed as DD/MM/YYYY. */
export type DocumentsDraft = {
  licenceNumber: string;
  licenceExpiry: string;
  licencePhoto: string | null;
  eidNumber: string;
  eidExpiry: string;
  eidPhoto: string | null;
  mulkiyaPhoto: string | null;
};

export const emptyDocumentsDraft: DocumentsDraft = {
  licenceNumber: "",
  licenceExpiry: "",
  licencePhoto: null,
  eidNumber: "",
  eidExpiry: "",
  eidPhoto: null,
  mulkiyaPhoto: null,
};

// ---------- dates ----------

const pad = (n: number) => String(n).padStart(2, "0");

/** "2027-03-14" → local midnight of that day. */
const dayOf = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** "2027-03-14" → "14/03/2027" (the format used on UAE cards). */
export const formatExpiry = (iso: string) => {
  const d = dayOf(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/** Keeps digits and adds the slashes while typing: "1403" → "14/03". */
export const formatDateInput = (text: string) => {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
};

/** "14/03/2027" → "2027-03-14", or null when it isn't a real date. */
export const parseExpiry = (text: string): string | null => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
};

/** Whole days from today to the expiry day (negative once expired). */
export const daysUntil = (iso: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((dayOf(iso).getTime() - today.getTime()) / 86_400_000);
};

export type ExpiryState = "expired" | "soon" | "ok";
export const expiryState = (iso: string): ExpiryState => {
  const days = daysUntil(iso);
  return days < 0 ? "expired" : days <= EXPIRY_WARNING_DAYS ? "soon" : "ok";
};

/** Error for a typed expiry date, shown once the date is complete. */
const expiryError = (t: TFunction, text: string) => {
  if (text.length < 10) return undefined;
  const iso = parseExpiry(text);
  if (!iso) return t("driver.docDateInvalid");
  if (daysUntil(iso) < 0) return t("driver.docDateExpired");
  return undefined;
};

// ---------- Emirates ID ----------

/** "784199012345671" → "784-1990-1234567-1". */
export const formatEidInput = (text: string) => {
  const d = text.replace(/\D/g, "").slice(0, 15);
  return [d.slice(0, 3), d.slice(3, 7), d.slice(7, 14), d.slice(14)].filter(Boolean).join("-");
};
const isValidEid = (text: string) => /^784\d{12}$/.test(text.replace(/\D/g, ""));
const isValidLicence = (text: string) => /^[A-Z0-9-]{5,20}$/i.test(text.trim());

// ---------- draft <-> API ----------

/** The form's values as the API takes them, or null while something is missing or wrong. */
export function documentsFromDraft(d: DocumentsDraft): DriverDocumentsInput | null {
  const licenceExpiry = parseExpiry(d.licenceExpiry);
  const eidExpiry = parseExpiry(d.eidExpiry);
  if (!isValidLicence(d.licenceNumber) || !licenceExpiry || daysUntil(licenceExpiry) < 0 || !d.licencePhoto) return null;
  if (!isValidEid(d.eidNumber) || !eidExpiry || daysUntil(eidExpiry) < 0 || !d.eidPhoto) return null;
  if (!d.mulkiyaPhoto) return null;
  return {
    licence: { number: d.licenceNumber.trim().toUpperCase(), expiry: licenceExpiry, photo: d.licencePhoto },
    emiratesId: { number: d.eidNumber.replace(/\D/g, ""), expiry: eidExpiry, photo: d.eidPhoto },
    mulkiya: { photo: d.mulkiyaPhoto },
  };
}

/** Pre-fills the form from documents already on file. */
export const draftFromDocuments = (docs: DriverDocumentsInput): DocumentsDraft => ({
  licenceNumber: docs.licence.number ?? "",
  licenceExpiry: docs.licence.expiry ? formatExpiry(docs.licence.expiry) : "",
  licencePhoto: docs.licence.photo || null,
  eidNumber: formatEidInput(docs.emiratesId.number ?? ""),
  eidExpiry: docs.emiratesId.expiry ? formatExpiry(docs.emiratesId.expiry) : "",
  eidPhoto: docs.emiratesId.photo || null,
  mulkiyaPhoto: docs.mulkiya.photo || null,
});

/** Documents with an expiry date that has passed or is within the warning window. */
export function expiringDocuments(docs: DriverDocuments | null | undefined) {
  if (!docs) return [];
  const list: { labelKey: string; expiry: string; state: ExpiryState }[] = [];
  if (docs.licence.expiry) list.push({ labelKey: "driver.docLicence", expiry: docs.licence.expiry, state: expiryState(docs.licence.expiry) });
  if (docs.emiratesId.expiry) list.push({ labelKey: "driver.docEmiratesId", expiry: docs.emiratesId.expiry, state: expiryState(docs.emiratesId.expiry) });
  return list.filter((d) => d.state !== "ok");
}

// ---------- form ----------

const ltr = { writingDirection: "ltr" as const };

function FormSection({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <View className="mb-2">
      <View className="mb-3 flex-row items-center gap-2">
        <View className="h-7 w-7 items-center justify-center rounded-full bg-brand-light">
          <Ionicons name={icon} size={14} color={colors.brandDark} />
        </View>
        <Text className="font-inter-semibold text-sm">{title}</Text>
      </View>
      {children}
    </View>
  );
}

/** Driving licence, Emirates ID and Mulkiya: numbers, expiry dates and photos. */
export function DocumentsForm({ value, onChange }: { value: DocumentsDraft; onChange: (v: DocumentsDraft) => void }) {
  const t = useT();
  const set = (patch: Partial<DocumentsDraft>) => onChange({ ...value, ...patch });
  const eidDigits = value.eidNumber.replace(/\D/g, "");

  return (
    <View>
      <FormSection icon="car-sport-outline" title={t("driver.docLicence")}>
        <TextField
          label={t("driver.docLicenceNumber")}
          value={value.licenceNumber}
          onChangeText={(x) => set({ licenceNumber: x.toUpperCase() })}
          placeholder={t("driver.docLicenceNumberPlaceholder")}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={20}
          style={ltr}
        />
        <TextField
          label={t("driver.docExpiry")}
          value={value.licenceExpiry}
          onChangeText={(x) => set({ licenceExpiry: formatDateInput(x) })}
          placeholder={t("driver.docDatePlaceholder")}
          keyboardType="number-pad"
          maxLength={10}
          error={expiryError(t, value.licenceExpiry)}
          style={ltr}
        />
        <PhotoUpload
          compact
          label={t("driver.docLicencePhoto")}
          a11yLabel={t("driver.docUploadA11y", { doc: t("driver.docLicence") })}
          uri={value.licencePhoto}
          onChange={(uri) => set({ licencePhoto: uri })}
        />
      </FormSection>

      <FormSection icon="id-card-outline" title={t("driver.docEmiratesId")}>
        <TextField
          label={t("driver.docEidNumber")}
          value={value.eidNumber}
          onChangeText={(x) => set({ eidNumber: formatEidInput(x) })}
          placeholder="784-1990-1234567-1"
          keyboardType="number-pad"
          maxLength={18}
          error={eidDigits.length === 15 && !isValidEid(eidDigits) ? t("driver.docEidInvalid") : undefined}
          style={ltr}
        />
        <TextField
          label={t("driver.docExpiry")}
          value={value.eidExpiry}
          onChangeText={(x) => set({ eidExpiry: formatDateInput(x) })}
          placeholder={t("driver.docDatePlaceholder")}
          keyboardType="number-pad"
          maxLength={10}
          error={expiryError(t, value.eidExpiry)}
          style={ltr}
        />
        <PhotoUpload
          compact
          label={t("driver.docEidPhoto")}
          a11yLabel={t("driver.docUploadA11y", { doc: t("driver.docEmiratesId") })}
          uri={value.eidPhoto}
          onChange={(uri) => set({ eidPhoto: uri })}
        />
      </FormSection>

      <FormSection icon="document-text-outline" title={t("driver.docMulkiya")}>
        <PhotoUpload
          compact
          label={t("driver.docMulkiyaPhoto")}
          a11yLabel={t("driver.docUploadA11y", { doc: t("driver.docMulkiya") })}
          uri={value.mulkiyaPhoto}
          onChange={(uri) => set({ mulkiyaPhoto: uri })}
        />
      </FormSection>
    </View>
  );
}

// ---------- status ----------

const STATUS: Record<DocumentsStatus, { labelKey: string; icon: IconName; bg: string; text: string; color: string }> = {
  pending: { labelKey: "driver.docStatusPending", icon: "time-outline", bg: "bg-[#E0F2FE]", text: "text-[#0369A1]", color: "#0369A1" },
  approved: { labelKey: "driver.docStatusApproved", icon: "checkmark-circle-outline", bg: "bg-brand-light", text: "text-brand-dark", color: colors.brandDark },
  rejected: { labelKey: "driver.docStatusRejected", icon: "close-circle-outline", bg: "bg-danger-light", text: "text-danger", color: colors.danger },
};

export function DocumentsStatusChip({ status }: { status: DocumentsStatus }) {
  const t = useT();
  const s = STATUS[status];
  return (
    <View className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${s.bg}`}>
      <Ionicons name={s.icon} size={11} color={s.color} />
      <Text className={`font-inter-medium text-[10px] ${s.text}`}>{t(s.labelKey)}</Text>
    </View>
  );
}

/**
 * Driver home banner: documents under review or rejected (the rider can't go online), or documents
 * that expire soon. Nothing when everything is in order.
 */
export function DocumentsBanner({ docs, onUpdate }: { docs: DriverDocuments | null | undefined; onUpdate: () => void }) {
  const t = useT();
  if (!docs) return null;
  const expiring = expiringDocuments(docs);
  if (docs.status === "approved" && expiring.length === 0) return null;

  const blocked = docs.status !== "approved";
  const rejected = docs.status === "rejected";
  const title = rejected ? t("driver.docBannerRejectedTitle") : blocked ? t("driver.docBannerPendingTitle") : t("driver.docBannerExpiryTitle");
  const body = rejected
    ? docs.rejectionReason
      ? t("driver.docBannerRejectedReason", { reason: docs.rejectionReason })
      : t("driver.docBannerRejectedBody")
    : blocked
      ? t("driver.docBannerPendingBody")
      : expiring
          .map((d) =>
            t(d.state === "expired" ? "driver.docExpiredOn" : "driver.docExpiresIn", {
              doc: t(d.labelKey),
              n: daysUntil(d.expiry),
              date: `⁦${formatExpiry(d.expiry)}⁩`,
            }),
          )
          .join("\n");
  const danger = rejected || expiring.some((d) => d.state === "expired");
  const showAction = rejected || !blocked;

  return (
    <Pressable
      accessibilityRole={showAction ? "button" : undefined}
      disabled={!showAction}
      onPress={onUpdate}
      className={`mb-4 flex-row items-start gap-3 rounded-2xl px-4 py-4 ${danger ? "bg-danger-light" : "bg-brand-lighter"}`}
    >
      <Ionicons
        name={blocked && !rejected ? "hourglass-outline" : danger ? "alert-circle-outline" : "calendar-outline"}
        size={20}
        color={danger ? colors.danger : colors.brand}
        style={{ marginTop: 1 }}
      />
      <View className="flex-1">
        <Text className={`font-inter-semibold text-sm ${danger ? "text-danger" : "text-brand-dark"}`}>{title}</Text>
        <Text className={`mt-1 text-xs leading-5 ${danger ? "text-danger" : "text-brand-dark"}`}>{body}</Text>
        {showAction && (
          <View className="mt-2 flex-row items-center gap-1">
            <Text className={`font-inter-semibold text-xs ${danger ? "text-danger" : "text-brand"}`}>{t("driver.docUpdate")}</Text>
            <DirIcon name="chevron-forward" size={12} color={danger ? colors.danger : colors.brand} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

function ExpiryNote({ iso }: { iso: string }) {
  const t = useT();
  const state = expiryState(iso);
  const date = `⁦${formatExpiry(iso)}⁩`;
  if (state === "ok") return <Text className="mt-0.5 text-xs text-body">{t("driver.docExpiresOn", { date })}</Text>;
  return (
    <View className="mt-0.5 flex-row items-center gap-1">
      <Ionicons name="alert-circle" size={12} color={state === "expired" ? colors.danger : "#B45309"} />
      <Text className={`text-xs ${state === "expired" ? "text-danger" : "text-[#B45309]"}`}>
        {t(state === "expired" ? "driver.docExpiredShort" : "driver.docExpiresSoon", { date, n: daysUntil(iso) })}
      </Text>
    </View>
  );
}

function DocumentRow({ icon, title, number, expiry, divider }: { icon: IconName; title: string; number?: string; expiry?: string; divider: boolean }) {
  const t = useT();
  return (
    <View className={`flex-row items-center gap-3 py-3.5 ${divider ? "border-b border-line" : ""}`}>
      <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-lighter">
        <Ionicons name={icon} size={18} color={colors.brand} />
      </View>
      <View className="flex-1">
        <Text className="font-inter-medium text-sm">{title}</Text>
        {number ? (
          <View style={{ direction: "ltr" }} className="self-start">
            <Text className="mt-0.5 text-xs text-muted">{number}</Text>
          </View>
        ) : (
          <Text className="mt-0.5 text-xs text-muted">{t("driver.docPhotoOnFile")}</Text>
        )}
        {expiry && <ExpiryNote iso={expiry} />}
      </View>
    </View>
  );
}

/** Driver profile: the documents on file with their expiry dates. */
export function DocumentsSection({ docs, onUpdate }: { docs: DriverDocuments | null | undefined; onUpdate: () => void }) {
  const t = useT();
  return (
    <View className="mt-6">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Text className="font-inter-semibold text-sm">{t("driver.documentsSection")}</Text>
          {docs && <DocumentsStatusChip status={docs.status} />}
        </View>
        <Pressable hitSlop={8} onPress={onUpdate}>
          <Text className="font-inter-medium text-xs text-brand">{docs ? t("driver.docUpdateShort") : t("driver.docAdd")}</Text>
        </Pressable>
      </View>
      {docs ? (
        <>
          <DocumentRow icon="car-sport-outline" title={t("driver.docLicence")} number={docs.licence.number} expiry={docs.licence.expiry} divider />
          <DocumentRow
            icon="id-card-outline"
            title={t("driver.docEmiratesId")}
            number={docs.emiratesId.number ? formatEidInput(docs.emiratesId.number) : undefined}
            expiry={docs.emiratesId.expiry}
            divider
          />
          <DocumentRow icon="document-text-outline" title={t("driver.docMulkiya")} divider={false} />
          {docs.status === "rejected" && docs.rejectionReason && (
            <Text className="mt-1 text-xs text-danger">{t("driver.docBannerRejectedReason", { reason: docs.rejectionReason })}</Text>
          )}
        </>
      ) : (
        <Text className="mt-2 text-xs text-body">{t("driver.docNoneOnFile")}</Text>
      )}
    </View>
  );
}
