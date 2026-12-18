/**
 * Pricing rules shared by the fare preview (Settings → Pricing), dashboard-created orders and the fake API.
 * The mobile app (mobile/src/lib/pricing.ts) and the website quote (website/src/lib/pricing.ts) use the
 * same rules with the default values — change them together until the backend serves prices.
 */
import type { PricingSettings, ServiceType, Speed, Vehicle } from "@/api/types";

/** UAE VAT. Every price on the platform already includes it. */
export const VAT_RATE = 0.05;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The VAT inside a VAT-inclusive amount: total × 5 / 105. */
export const vatIncluded = (total: number) => round2((total * VAT_RATE) / (1 + VAT_RATE));

export type Fare = {
  base: number;
  distance: number;
  /** base + distance, before the minimum and express. */
  raw: number;
  minimumApplied: boolean;
  expressExtra: number;
  fee: number;
  rider: number;
  platform: number;
};

/** fee = max(minimum, base + perKm × km) × (express ? multiplier : 1). Null when a value is invalid. */
export function computeFare(p: PricingSettings, vehicle: Vehicle, km: number, express: boolean): Fare | null {
  const base = p.baseFee[vehicle];
  const distance = p.perKm[vehicle] * km;
  const values = [base, distance, p.minimumFee, p.expressMultiplier, p.riderShare];
  if (values.some((v) => !Number.isFinite(v))) return null;
  if (base < 0 || distance < 0 || p.minimumFee < 0 || p.expressMultiplier < 1 || p.riderShare < 0 || p.riderShare > 1) return null;
  const raw = base + distance;
  const floor = Math.max(p.minimumFee, raw);
  const fee = floor * (express ? p.expressMultiplier : 1);
  const rider = fee * p.riderShare;
  return { base, distance, raw, minimumApplied: p.minimumFee > raw, expressExtra: fee - floor, fee, rider, platform: fee - rider };
}

export type OrderQuote = Fare & {
  /** Flat fee for personal shopping orders (0 otherwise). */
  shopping: number;
  /** What the customer pays, rounded to whole dirhams like the app. */
  total: number;
  vat: number;
};

/** Full delivery fee for an order: fare + personal shopping fee, rounded to whole AED. */
export function quoteOrder(p: PricingSettings, input: { vehicle: Vehicle; speed: Speed; service: ServiceType; km: number }): OrderQuote | null {
  const fare = computeFare(p, input.vehicle, input.km, input.speed === "express");
  if (!fare) return null;
  const shopping = input.service === "shopping" ? p.shoppingFee : 0;
  const total = Math.round(fare.fee + shopping);
  return { ...fare, shopping, total, vat: vatIncluded(total) };
}

/** Road distance estimate between two points: straight line × 1.3 (same factor as the app). */
export function roadKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(s)) * 1.3;
  return Math.max(1.2, Math.round(km * 10) / 10);
}

/** Delivery window in minutes (same rule as the sample data). */
export function etaWindow(km: number, speed: Speed): [number, number] {
  const low = Math.round(10 + km * (speed === "express" ? 2.2 : 3));
  return [low, low + 10];
}

// ---------- refunds ----------

/** Money already given back on an order. */
export const refundedTotal = (o: { refunds?: { amount: number }[] }) => round2((o.refunds ?? []).reduce((s, r) => s + r.amount, 0));

/** How much can still be refunded: paid, non-cash orders only, up to what the customer paid. */
export function refundableAmount(o: { paymentMethod: string; paymentStatus: string; total: number; refunds?: { amount: number }[] }) {
  if (o.paymentMethod === "cash") return 0;
  if (o.paymentStatus !== "paid" && o.paymentStatus !== "partially-refunded") return 0;
  return Math.max(0, round2(o.total - refundedTotal(o)));
}
