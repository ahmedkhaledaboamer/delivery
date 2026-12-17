import { useEffect, useState } from "react";
import type { Order } from "@/api/types";
import { pointOnCurve } from "@/components/ui";
import { coordsOf, type LatLng } from "@/lib/geo";

/** A rider position older than this is treated as lost (phone offline, app closed…). */
const FRESH_MS = 2 * 60_000;
/** Demo: minutes a rider takes to reach the pickup after accepting. */
const APPROACH_MIN = 12;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Re-renders every `ms` while `active`, so time-based positions move between refreshes. */
function useNow(active: boolean, ms = 5_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return now;
}

/**
 * Where to draw the rider on the customer's map.
 * 1. The position the rider's phone reported (driver app → riderLocation), when it is recent.
 * 2. Otherwise (simulator, location permission denied, demo data) an estimate along the route from the
 *    accept / pickup time and the ETA. DEMO ONLY: remove the estimate once real riders always report
 *    their location through the API.
 */
export function useRiderPosition(order: Order | undefined): LatLng | undefined {
  const moving = !!order && (order.status === "rider-assigned" || order.status === "picked-up");
  const now = useNow(moving);
  if (!order || !moving || !order.rider) return undefined;

  const live = order.riderLocation;
  if (live && now - new Date(live.at).getTime() < FRESH_MS) return { latitude: live.latitude, longitude: live.longitude };

  const pickup = coordsOf(order.pickup);
  const dropoff = coordsOf(order.dropoffs[0]);
  if (!pickup) return undefined;

  if (order.status === "rider-assigned") {
    // Rider starts ~1 km away and rides to the pickup.
    const start = { latitude: pickup.latitude + 0.008, longitude: pickup.longitude + 0.006 };
    const since = order.acceptedAt ? now - new Date(order.acceptedAt).getTime() : 0;
    const t = clamp(since / (APPROACH_MIN * 60_000), 0, 0.92);
    return { latitude: start.latitude + (pickup.latitude - start.latitude) * t, longitude: start.longitude + (pickup.longitude - start.longitude) * t };
  }

  if (!dropoff) return pickup;
  const minutes = (order.etaMinutes[0] + order.etaMinutes[1]) / 2;
  const since = order.pickedUpAt ? now - new Date(order.pickedUpAt).getTime() : 0;
  return pointOnCurve(pickup, dropoff, clamp(since / (minutes * 60_000), 0, 0.95));
}
