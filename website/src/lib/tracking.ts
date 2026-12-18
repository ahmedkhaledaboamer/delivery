import { etaRange, roadDistanceKm, type Vehicle } from "./pricing";
import { zoneById } from "./zones";

/**
 * Order lookup for the public tracking page (/[lang]/track), e.g. for a recipient who got an SMS link.
 *
 * DEMO ONLY — there is no backend yet, so `lookupOrder` knows two sample orders and nothing else.
 * When the API exists, replace its body with a request to it (keep the `TrackedOrder` shape so the page doesn't change).
 * For the real thing:
 * - put an unguessable tracking token in SMS links instead of relying on the sequential order number;
 * - return only what a recipient needs (areas, rider first name, times) — never full addresses or phone numbers.
 */

export type TrackStatus = "finding-rider" | "rider-assigned" | "picked-up" | "delivered" | "cancelled";

export type TrackedOrder = {
  /** "APX-10428" */
  code: string;
  status: TrackStatus;
  /** Sample data (until the API is connected). */
  demo: boolean;
  vehicle: Vehicle;
  /** Zone ids (src/lib/zones.ts). */
  pickupZone: string;
  dropoffZone: string;
  riderFirstName?: string;
  /** Minutes left until delivery, while the order is active. */
  etaMinutes?: [number, number];
  /** 0..1 along the rider's current leg: to the pickup (rider-assigned) or to the drop-off (picked-up). */
  progress: number;
  /** ISO times of each step, null while it hasn't happened. */
  timeline: { confirmed: string | null; assigned: string | null; pickedUp: string | null; delivered: string | null };
};

export const DEMO_CODES = ["APX-10428", "APX-10390"] as const;

/** "#apx 10428", "APX10428" or "10428" → "APX-10428"; anything else → null. */
export function normalizeOrderCode(raw: string): string | null {
  const digits = raw.trim().toUpperCase().replace(/^#/, "").replace(/^APX[-\s]?/, "");
  return /^\d{4,8}$/.test(digits) ? `APX-${digits}` : null;
}

/** Looks an order up by its normalized code. Resolves to null when there is no such order. */
export async function lookupOrder(code: string): Promise<TrackedOrder | null> {
  // Stand-in for the network request.
  await new Promise((resolve) => setTimeout(resolve, 500));

  const now = Date.now();
  const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

  if (code === "APX-10428") {
    // On the way: picked up 12 minutes ago, Al Barsha → Dubai Marina by motorcycle.
    const [min, max] = etaRange(roadDistanceKm(zoneById("barsha"), zoneById("marina")), "motorcycle");
    const elapsed = 12;
    return {
      code,
      status: "picked-up",
      demo: true,
      vehicle: "motorcycle",
      pickupZone: "barsha",
      dropoffZone: "marina",
      riderFirstName: "Khalid",
      etaMinutes: [Math.max(3, min - elapsed), Math.max(8, max - elapsed)],
      progress: Math.min(0.85, elapsed / min),
      timeline: { confirmed: ago(27), assigned: ago(25), pickedUp: ago(elapsed), delivered: null },
    };
  }
  if (code === "APX-10390") {
    // Delivered earlier today: Business Bay → JLT by car.
    return {
      code,
      status: "delivered",
      demo: true,
      vehicle: "car",
      pickupZone: "business-bay",
      dropoffZone: "jlt",
      riderFirstName: "Omar",
      progress: 1,
      timeline: { confirmed: ago(214), assigned: ago(211), pickedUp: ago(196), delivered: ago(152) },
    };
  }
  return null;
}
