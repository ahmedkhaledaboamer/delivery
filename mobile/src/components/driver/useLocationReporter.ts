import { useEffect } from "react";
import * as Location from "expo-location";
import { driverApi } from "@/api/driver";
import { useDriverState } from "./helpers";

/**
 * While the rider is online with an active job, shares the phone's position with that job so the
 * customer's map can follow it (foreground only: expo-location `watchPositionAsync`).
 * Without location permission nothing is sent and the customer sees the estimated position instead.
 */
export function useLocationReporter() {
  const { online, activeOrderId } = useDriverState();

  useEffect(() => {
    if (!online || !activeOrderId) return;
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    (async () => {
      try {
        const current = await Location.getForegroundPermissionsAsync();
        const perm = current.granted || !current.canAskAgain ? current : await Location.requestForegroundPermissionsAsync();
        if (cancelled || !perm.granted) return;
        const sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, timeInterval: 5_000, distanceInterval: 25 },
          (loc) => {
            void driverApi
              .updateLocation(activeOrderId, { latitude: loc.coords.latitude, longitude: loc.coords.longitude })
              .catch(() => undefined);
          },
        );
        if (cancelled) sub.remove();
        else subscription = sub;
      } catch {
        // Location services off or unavailable: the customer falls back to the estimated position.
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [online, activeOrderId]);
}
