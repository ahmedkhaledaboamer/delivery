import { ZONES } from "./zones";

/**
 * Website lead forms ("Apply to ride", "Delivery for your business").
 * The same rules run in the browser (instant feedback) and in the Server Action (src/lib/lead-action.ts),
 * which never trusts what the browser sends.
 */

export type LeadKind = "rider" | "business";

export const LEAD_HASH: Record<LeadKind, string> = { rider: "#apply-rider", business: "#apply-business" };

export const VEHICLES = ["motorcycle", "car"] as const;
export const YES_NO = ["yes", "no"] as const;
export const BUSINESS_TYPES = ["restaurant", "grocery", "pharmacy", "retail", "electronics", "flowers", "ecommerce", "other"] as const;
export const VOLUMES = ["under100", "100to500", "500to2000", "over2000"] as const;

/** Name of the hidden anti-bot field. People never see it; bots that fill every input do. */
export const HONEYPOT = "company_website";

export type RiderLead = {
  kind: "rider";
  fullName: string;
  phone: string;
  email: string;
  vehicle: (typeof VEHICLES)[number];
  zone: string;
  licence: (typeof YES_NO)[number];
  emiratesId: (typeof YES_NO)[number];
};

export type BusinessLead = {
  kind: "business";
  company: string;
  contactName: string;
  phone: string;
  email: string;
  businessType: (typeof BUSINESS_TYPES)[number];
  volume: (typeof VOLUMES)[number];
  message: string;
};

export type Lead = RiderLead | BusinessLead;

export type LeadErrorCode = "required" | "name" | "phone" | "email" | "choice" | "consent" | "tooLong";
export type LeadErrors = Partial<Record<string, LeadErrorCode>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** "+971 (50) 123-4567" → "+971501234567". */
export const normalizePhone = (raw: string) => raw.replace(/[\s().-]/g, "");

const oneOf = <T extends string>(list: readonly T[], value: string): value is T => (list as readonly string[]).includes(value);

/**
 * Reads and checks a submitted form. `get` returns the trimmed text of a field ("" when missing).
 * Returns the clean lead, or the error code of every field that needs fixing.
 */
export function parseLead(kind: LeadKind, get: (name: string) => string): { lead: Lead | null; errors: LeadErrors } {
  const errors: LeadErrors = {};

  const text = (name: string, opts: { min?: number; max: number; code?: LeadErrorCode; optional?: boolean }) => {
    const value = get(name);
    if (!value) {
      if (!opts.optional) errors[name] = "required";
    } else if (value.length > opts.max) errors[name] = "tooLong";
    else if (opts.min && value.length < opts.min) errors[name] = opts.code ?? "required";
    return value;
  };
  const phone = () => {
    const value = normalizePhone(get("phone"));
    if (!value) errors.phone = "required";
    else if (!/^\+?\d{7,15}$/.test(value)) errors.phone = "phone";
    return value;
  };
  const email = (optional: boolean) => {
    const value = get("email");
    if (!value) {
      if (!optional) errors.email = "required";
    } else if (value.length > 120 || !EMAIL.test(value)) errors.email = "email";
    return value;
  };
  const choice = <T extends string>(name: string, list: readonly T[]): T => {
    const value = get(name);
    if (!oneOf(list, value)) errors[name] = value ? "choice" : "required";
    return value as T;
  };

  let lead: Lead;
  if (kind === "rider") {
    lead = {
      kind,
      fullName: text("fullName", { min: 2, max: 80, code: "name" }),
      phone: phone(),
      email: email(true),
      vehicle: choice("vehicle", VEHICLES),
      zone: choice(
        "zone",
        ZONES.map((z) => z.id),
      ),
      licence: choice("licence", YES_NO),
      emiratesId: choice("emiratesId", YES_NO),
    };
  } else {
    lead = {
      kind,
      company: text("company", { min: 2, max: 100 }),
      contactName: text("contactName", { min: 2, max: 80, code: "name" }),
      phone: phone(),
      email: email(false),
      businessType: choice("businessType", BUSINESS_TYPES),
      volume: choice("volume", VOLUMES),
      message: text("message", { max: 1000, optional: true }),
    };
  }
  if (get("consent") !== "on") errors.consent = "consent";

  return Object.keys(errors).length ? { lead: null, errors } : { lead, errors };
}
