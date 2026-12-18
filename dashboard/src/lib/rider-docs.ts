import type { DocumentStatus, Rider, RiderDocument, RiderDocumentType } from "@/api/types";

/** Documents expiring within this many days are flagged. */
export const EXPIRY_WARNING_DAYS = 30;
const DAY = 86_400_000;

export const DOC_TYPES: RiderDocumentType[] = ["licence", "emirates-id", "registration", "insurance"];

export type ExpiryState = "expired" | "expiring" | "valid";

export function expiryState(expiresAt: string, now = Date.now()): ExpiryState {
  const t = Date.parse(expiresAt);
  if (t < now) return "expired";
  if (t - now <= EXPIRY_WARNING_DAYS * DAY) return "expiring";
  return "valid";
}

/** Whole days until the document expires (negative once expired). */
export const daysLeft = (expiresAt: string, now = Date.now()) => Math.ceil((Date.parse(expiresAt) - now) / DAY);

/** The rider's most urgent expiry warning, if any. */
export function worstExpiry(r: Pick<Rider, "docs">, now = Date.now()): ExpiryState {
  const states = (r.docs ?? []).map((d) => expiryState(d.expiresAt, now));
  return states.includes("expired") ? "expired" : states.includes("expiring") ? "expiring" : "valid";
}

/** Overall verification state from the individual documents. */
export function overallDocStatus(docs: RiderDocument[]): DocumentStatus {
  if (docs.some((d) => d.status === "rejected")) return "rejected";
  if (docs.length && docs.every((d) => d.status === "approved")) return "approved";
  return "pending";
}
