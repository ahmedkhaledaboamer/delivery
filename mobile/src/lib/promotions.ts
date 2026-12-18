import type { Speed } from "@/store/slices/deliverySlice";

/**
 * Promo codes.
 * This catalog MIRRORS the dashboard's promotions (dashboard/src/api/seed.ts → `promotions`) until the
 * API exists; then the server owns the catalog and validatePromo() in src/api/mock.ts becomes
 * `POST /promotions/validate`. Keep codes, values and statuses in sync with the dashboard.
 *
 * evaluatePromo() is pure: the fake API uses it to validate and to price orders, and the review screens
 * use it to show the same discount before the order is placed.
 */

export type PromoType = "percent" | "fixed" | "free-delivery";
export type PromoStatus = "active" | "scheduled" | "paused" | "expired";
export type PromoAudience = "all" | "new" | "gold" | "stores";

export type Promo = {
  code: string;
  type: PromoType;
  /** Percent (0..100) or AED, depending on `type`. Unused for free delivery. */
  value: number;
  /** Minimum order (delivery + service fees before discounts), AED. 0 = none. */
  minOrder: number;
  audience: PromoAudience;
  status: PromoStatus;
  /** Extra rule beyond the dashboard fields. */
  only?: "express" | "weekend";
};

export const PROMOTIONS: Promo[] = [
  { code: "WELCOME10", type: "fixed", value: 10, minOrder: 0, audience: "new", status: "active" },
  { code: "RUSH10", type: "fixed", value: 10, minOrder: 30, audience: "all", status: "active", only: "express" },
  { code: "WEEKEND15", type: "fixed", value: 15, minOrder: 40, audience: "all", status: "active", only: "weekend" },
  { code: "FREEDEL", type: "free-delivery", value: 0, minOrder: 0, audience: "gold", status: "active" },
  { code: "STORE20", type: "percent", value: 20, minOrder: 0, audience: "stores", status: "paused" },
  { code: "NATIONALDAY", type: "percent", value: 25, minOrder: 25, audience: "all", status: "scheduled" },
  { code: "NEWYEAR27", type: "fixed", value: 20, minOrder: 50, audience: "all", status: "scheduled" },
  { code: "SUMMER26", type: "percent", value: 15, minOrder: 0, audience: "all", status: "expired" },
  { code: "RAMADAN26", type: "free-delivery", value: 0, minOrder: 30, audience: "all", status: "expired" },
];

export type PromoContext = {
  /** Delivery fee(s) only — what "free delivery" waives. */
  deliveryFee: number;
  /** Delivery + service fees (personal shopping) before any discount. */
  subtotal: number;
  speed: Speed | null;
  /** No earlier (non-cancelled) orders on this account. */
  isFirstOrder: boolean;
  tier: "silver" | "gold" | "platinum";
  account: "customer" | "store";
  /** When the delivery happens (scheduled time, or now) — used by weekend-only codes. */
  when: Date;
};

export type PromoErrorReason =
  | "invalid"
  | "paused"
  | "notStarted"
  | "expired"
  | "minOrder"
  | "firstOrderOnly"
  | "expressOnly"
  | "weekendOnly"
  | "goldOnly"
  | "storesOnly";

export type PromoResult =
  | { ok: true; code: string; discount: number; promo: Promo }
  | { ok: false; code: string; reason: PromoErrorReason; minOrder?: number };

export const normalizeCode = (code: string) => code.trim().toUpperCase();

/** UAE weekend: Saturday and Sunday. */
const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

export function evaluatePromo(rawCode: string, ctx: PromoContext): PromoResult {
  const code = normalizeCode(rawCode);
  const promo = PROMOTIONS.find((p) => p.code === code);
  if (!promo) return { ok: false, code, reason: "invalid" };
  if (promo.status === "paused") return { ok: false, code, reason: "paused" };
  if (promo.status === "scheduled") return { ok: false, code, reason: "notStarted" };
  if (promo.status === "expired") return { ok: false, code, reason: "expired" };
  if (promo.audience === "new" && !ctx.isFirstOrder) return { ok: false, code, reason: "firstOrderOnly" };
  if (promo.audience === "gold" && ctx.tier !== "gold" && ctx.tier !== "platinum") return { ok: false, code, reason: "goldOnly" };
  if (promo.audience === "stores" && ctx.account !== "store") return { ok: false, code, reason: "storesOnly" };
  if (promo.only === "express" && ctx.speed !== "minutes") return { ok: false, code, reason: "expressOnly" };
  if (promo.only === "weekend" && !isWeekend(ctx.when)) return { ok: false, code, reason: "weekendOnly" };
  if (ctx.subtotal < promo.minOrder) return { ok: false, code, reason: "minOrder", minOrder: promo.minOrder };

  const raw =
    promo.type === "fixed"
      ? promo.value
      : promo.type === "percent"
        ? Math.round((ctx.subtotal * promo.value) / 100)
        : ctx.deliveryFee;
  return { ok: true, code, discount: Math.max(0, Math.min(raw, ctx.subtotal)), promo };
}

/** Error raised by the fake API's validatePromo(); `reason` maps to a translated message. */
export class PromoError extends Error {
  constructor(
    public reason: PromoErrorReason,
    public minOrder?: number,
  ) {
    super(reason);
    this.name = "PromoError";
  }
}
