/**
 * Delivery pricing and ETA — a copy of the mobile app's rules so the website quotes the same fare.
 * Source of truth: mobile/src/lib/pricing.ts and mobile/src/lib/geo.ts. Keep the numbers in sync
 * (and switch this to the real quote API once the backend exists).
 *
 * Fee = base + per-km rate × road distance, +50% for Express, rounded to whole AED, never below the minimum fee.
 * Prices are VAT-inclusive (UAE VAT 5%): the VAT share of a total is total × 5 / 105.
 */

export type Vehicle = "motorcycle" | "car";
export type Speed = "standard" | "express";
export type LatLng = { lat: number; lng: number };

export const BASE_FEE: Record<Vehicle, number> = { motorcycle: 15, car: 25 };
export const PER_KM_FEE: Record<Vehicle, number> = { motorcycle: 3, car: 4 };
export const EXPRESS_MULTIPLIER = 1.5;
export const PERSONAL_SHOPPING_FEE = 20;
/** Floor on the delivery fee, AED. */
export const MINIMUM_FEE = 15;
/** Charged only when the customer cancels after a rider has been assigned (free before that), AED. */
export const CANCELLATION_FEE = 5;
/** UAE VAT. Prices already include it. */
export const VAT_RATE = 0.05;

/** VAT contained in a VAT-inclusive amount, e.g. 88 → 4.19. */
export const vatIncluded = (total: number) => Math.round(((total * VAT_RATE) / (1 + VAT_RATE)) * 100) / 100;

/** Roads are ~30% longer than the straight line in a city grid. */
export const ROAD_FACTOR = 1.3;
/** Average city speed in km/h (motorcycles filter through traffic). */
const AVG_SPEED_KMH: Record<Vehicle, number> = { motorcycle: 30, car: 24 };
/** Fixed minutes for parking, handover etc. */
const HANDLING_MIN = 8;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Straight-line distance in km. */
export function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Estimated road distance, rounded to 0.1 km (minimum 0.5 km). */
export function roadDistanceKm(a: LatLng, b: LatLng) {
  const km = haversineKm(a, b) * ROAD_FACTOR;
  return Math.max(0.5, Math.round(km * 10) / 10);
}

/** Delivery window in minutes after pickup, e.g. [25, 35]. */
export function etaRange(km: number, vehicle: Vehicle): [number, number] {
  const travel = (km / AVG_SPEED_KMH[vehicle]) * 60 + HANDLING_MIN;
  const min = Math.max(10, Math.round(travel / 5) * 5);
  return [min, min + 10];
}

export type Quote = {
  distanceKm: number;
  etaMinutes: [number, number];
  base: number;
  perKm: number;
  distanceCharge: number;
  expressCharge: number;
  /** What the customer pays, whole AED, VAT included. */
  total: number;
  /** VAT contained in `total`. */
  vat: number;
};

export function quoteRoute(from: LatLng, to: LatLng, vehicle: Vehicle, speed: Speed): Quote {
  const distanceKm = roadDistanceKm(from, to);
  const base = BASE_FEE[vehicle];
  const perKm = PER_KM_FEE[vehicle];
  const distanceCharge = perKm * distanceKm;
  const standard = base + distanceCharge;
  const expressCharge = speed === "express" ? standard * (EXPRESS_MULTIPLIER - 1) : 0;
  const total = Math.max(MINIMUM_FEE, Math.round(standard + expressCharge));
  return {
    distanceKm,
    etaMinutes: etaRange(distanceKm, vehicle),
    base,
    perKm,
    distanceCharge,
    expressCharge,
    total,
    vat: vatIncluded(total),
  };
}
