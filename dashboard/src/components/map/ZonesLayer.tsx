import { Circle, Tooltip } from "react-leaflet";
import { useZones } from "@/api/hooks";
import { useI18n } from "@/i18n/context";
import { label } from "@/lib/labels";

/** Radius drawn around a zone's center (zones are points in the sample data). Same value as Settings → Zones. */
const ZONE_RADIUS_M = 1600;

/**
 * Service zones under the fleet: active zones as a faint brand ring, inactive ones dashed and dimmed with a label.
 * Not interactive, so riders, stops and routes on top stay clickable.
 */
export function ZonesLayer() {
  const { t, lang } = useI18n();
  const zones = useZones();
  return (
    <>
      {zones.data?.map((z) => (
        <Circle
          key={`${z.id}-${z.active}`}
          center={[z.lat, z.lng]}
          radius={ZONE_RADIUS_M}
          interactive={false}
          // className is only read when the circle is created; the key remounts it when the status changes.
          className={z.active ? "stroke-[var(--brand)] fill-[var(--brand)] [stroke-opacity:0.35]" : "stroke-[var(--ink-3)] fill-[var(--ink-3)]"}
          pathOptions={{
            weight: 1,
            fillOpacity: z.active ? 0.035 : 0.07,
            dashArray: z.active ? undefined : "4 5",
          }}
        >
          {!z.active && (
            <Tooltip permanent direction="center" className="opacity-80!">
              {z.name[lang]} · {label(t, "zoneState", "inactive")}
            </Tooltip>
          )}
        </Circle>
      ))}
    </>
  );
}
