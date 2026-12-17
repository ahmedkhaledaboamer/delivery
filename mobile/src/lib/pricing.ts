import type { Speed, Vehicle } from "@/store/slices/deliverySlice";
import { etaRange, hasCoords, LatLng, roadDistanceKm } from "./geo";

/**
 * Client-side pricing until the backend returns real quotes.
 * Fee = base + per-km rate, +50% for "Rush In Minutes" (express), rounded to whole AED, never below MINIMUM_FEE.
 * The website's live quote (website/src/lib/pricing.ts) and the dashboard's pricing settings
 * (dashboard/src/api/seed.ts) use the same numbers — change all three together.
 */

/** Fallbacks used ONLY when a stop has no coordinates (e.g. an old draft typed by hand). */
export const ROUTE_DISTANCE_KM = 4.2;
export const ETA_MINUTES: [number, number] = [25, 35];

export const PERSONAL_SHOPPING_FEE = 20;
export const TIP_OPTIONS = [5, 10, 15];

export const BASE_FEE: Record<Vehicle, number> = { motorcycle: 15, car: 25 };
export const PER_KM_FEE: Record<Vehicle, number> = { motorcycle: 3, car: 4 };
export const EXPRESS_MULTIPLIER = 1.5;
/** Lowest delivery fee we charge (before tip and discounts), AED. */
export const MINIMUM_FEE = 15;
/** Charged when the customer cancels after a rider has been assigned, AED. Free before that. */
export const CANCELLATION_FEE = 5;

/** UAE VAT. All prices are VAT-inclusive: the VAT is part of the total, never added on top. */
export const VAT_RATE = 0.05;
/**
 * Tax Registration Number printed on receipts. Placeholder: fill in once the company is VAT-registered.
 * The "TRN" line stays hidden while this is empty.
 */
export const TRN = "";

/** VAT already included in a VAT-inclusive amount: total × 5 / 105, rounded to fils (2 decimals). */
export const vatIncluded = (total: number) => Math.round(((total * VAT_RATE) / (1 + VAT_RATE)) * 100) / 100;

/** Loyalty: 50 points are worth AED 1 (matches the "AED 10 off for 500 points" reward). */
export const POINTS_PER_AED = 50;
/** Customers earn 1 point per AED of a delivered order's total. */
export const POINTS_EARNED_PER_AED = 1;

/**
 * Discount from loyalty points: whole AED only, capped at what is left to pay (`cap`).
 * Returns the AED discount and how many points it uses.
 */
export function pointsDiscount(points: number, cap: number): { amount: number; points: number } {
  const amount = Math.max(0, Math.min(Math.floor(points / POINTS_PER_AED), Math.floor(cap)));
  return { amount, points: amount * POINTS_PER_AED };
}

export function deliveryFee(vehicle: Vehicle | null, speed: Speed | null, km: number = ROUTE_DISTANCE_KM) {
  const v: Vehicle = vehicle ?? "motorcycle";
  const standard = BASE_FEE[v] + PER_KM_FEE[v] * Math.max(0, km);
  return Math.max(MINIMUM_FEE, Math.round(speed === "minutes" ? standard * EXPRESS_MULTIPLIER : standard));
}

export type RouteQuote = {
  distanceKm: number;
  etaMinutes: [number, number];
  fee: number;
  /** False when one of the points had no coordinates and the fallback values were used. */
  measured: boolean;
};

/** Distance, ETA and fee between two points (falls back to the demo constants without coordinates). */
export function quoteRoute(
  from: Partial<LatLng> | null | undefined,
  to: Partial<LatLng> | null | undefined,
  vehicle: Vehicle | null,
  speed: Speed | null,
): RouteQuote {
  if (hasCoords(from) && hasCoords(to)) {
    const distanceKm = roadDistanceKm(from, to);
    return { distanceKm, etaMinutes: etaRange(distanceKm, vehicle), fee: deliveryFee(vehicle, speed, distanceKm), measured: true };
  }
  return { distanceKm: ROUTE_DISTANCE_KM, etaMinutes: ETA_MINUTES, fee: deliveryFee(vehicle, speed, ROUTE_DISTANCE_KM), measured: false };
}
