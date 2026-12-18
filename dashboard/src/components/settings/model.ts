import type { Settings } from "@/api/types";

export const SETTINGS_TABS = ["general", "pricing", "zones", "team", "activity", "notifications", "appearance"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

export const parseTab = (raw: string | null): SettingsTab => ((SETTINGS_TABS as readonly string[]).includes(raw ?? "") ? (raw as SettingsTab) : "general");

/** Field path → translation key of the error message. */
export type SettingsErrors = Partial<Record<string, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (v: string) => EMAIL.test(v.trim());

/** Validate a settings draft. Percent fields are stored as 0..1. */
export function validateSettings(s: Settings): SettingsErrors {
  const e: SettingsErrors = {};
  const g = s.general;
  const p = s.pricing;

  if (!g.companyName.trim()) e["general.companyName"] = "settings.errRequired";
  if (!g.supportEmail.trim()) e["general.supportEmail"] = "settings.errRequired";
  else if (!isEmail(g.supportEmail)) e["general.supportEmail"] = "settings.errEmail";
  if (g.trn.trim() && !/^\d{15}$/.test(g.trn.replace(/\s+/g, ""))) e["general.trn"] = "settings.errTrn";
  if (!g.supportPhone.trim()) e["general.supportPhone"] = "settings.errRequired";
  else if (!/^\+?[\d\s()-]{7,}$/.test(g.supportPhone.trim())) e["general.supportPhone"] = "settings.errPhone";
  if (!Number.isFinite(g.maxAssignRadiusKm)) e["general.maxAssignRadiusKm"] = "settings.errNumber";
  else if (g.maxAssignRadiusKm <= 0) e["general.maxAssignRadiusKm"] = "settings.errPositive";

  const money = (path: string, v: number) => {
    if (!Number.isFinite(v)) e[path] = "settings.errNumber";
    else if (v < 0) e[path] = "settings.errNegative";
  };
  for (const vehicle of ["motorcycle", "car"] as const) {
    money(`pricing.baseFee.${vehicle}`, p.baseFee[vehicle]);
    money(`pricing.perKm.${vehicle}`, p.perKm[vehicle]);
  }
  money("pricing.shoppingFee", p.shoppingFee);
  money("pricing.minimumFee", p.minimumFee);
  money("pricing.cancellationFee", p.cancellationFee);

  if (!Number.isFinite(p.expressMultiplier)) e["pricing.expressMultiplier"] = "settings.errNumber";
  else if (p.expressMultiplier < 1) e["pricing.expressMultiplier"] = "settings.errMultiplier";

  const percent = (path: string, v: number) => {
    if (!Number.isFinite(v)) e[path] = "settings.errNumber";
    else if (v < 0 || v > 1) e[path] = "settings.errPercent";
  };
  percent("pricing.riderShare", p.riderShare);
  percent("pricing.storeCommission", p.storeCommission);
  return e;
}

/** Deep equality for the plain settings object (NaN counts as a change). */
export const sameSettings = (a: Settings, b: Settings) => JSON.stringify(a) === JSON.stringify(b);

// The fare formula lives in lib/pricing.ts (shared with dashboard-created orders and the fake API).
export { computeFare, type Fare } from "@/lib/pricing";
