"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Value } from "@/lib/tween";
import { useEffect, useRef } from "react";
import type { Locale } from "@/i18n/config";
import type { LatLng, Vehicle } from "@/lib/pricing";
import type { Zone } from "@/lib/zones";
import type { Phase } from "./types";

/**
 * Leaflet delivery map, used by the quote studio and the tracking page. Loaded only in the browser (both import it
 * with `next/dynamic` and `ssr: false`).
 * Draws the zones, pickup / drop-off pins, a curved route, and moves the rider along it as the
 * `approach` (rider → pickup) and `progress` (pickup → drop-off) values advance from 0 to 1.
 */

// Esri dark basemap, no API key (same provider as the dashboard). Tinted to the brand in globals.css.
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
const TILES = `${ESRI}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`;
const ATTRIBUTION =
  '&copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, HERE, Garmin &middot; &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

const svg = (body: string, size = 16) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const GLYPH = {
  box: svg('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>'),
  home: svg('<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-6h6v6"/>'),
  motorcycle: svg('<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>', 18),
  car: svg('<path d="M5 17h14v-5l-2-5H7l-2 5z"/><path d="M5 12h14"/><circle cx="8" cy="17.5" r="1.5"/><circle cx="16" cy="17.5" r="1.5"/>', 18),
};

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Pickup / drop-off pin with a pulsing ring and a name tag. */
const pinIcon = (kind: "pickup" | "dropoff", label: string) =>
  L.divIcon({
    className: "",
    html: `<div class="map-pin map-pin--${kind}"><span class="map-pin__ring"></span><span class="map-pin__core">${
      kind === "pickup" ? GLYPH.box : GLYPH.home
    }</span>${label ? `<span class="map-pin__label">${escapeHtml(label)}</span>` : ""}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });

type Pt = [number, number];

/** A gentle arc between two points (quadratic Bézier, computed on a locally flat projection). */
function arc(a: LatLng, b: LatLng, bend = 0.2, steps = 90): Pt[] {
  const k = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const [ax, ay, bx, by] = [a.lng * k, a.lat, b.lng * k, b.lat];
  const [cx, cy] = [(ax + bx) / 2 - (by - ay) * bend, (ay + by) / 2 + (bx - ax) * bend];
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * ax + 2 * u * t * cx + t * t * bx;
    const y = u * u * ay + 2 * u * t * cy + t * t * by;
    pts.push([y, x / k]);
  }
  return pts;
}

/** Point at fraction `t` of the path length, plus the path up to it. */
function along(pts: Pt[], t: number): { at: Pt; upTo: Pt[] } {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((s, d) => s + d, 0);
  let left = Math.min(1, Math.max(0, t)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i]) {
      const f = seg[i] === 0 ? 0 : left / seg[i];
      const at: Pt = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
      return { at, upTo: [...pts.slice(0, i + 1), at] };
    }
    left -= seg[i];
  }
  return { at: pts[pts.length - 1], upTo: pts };
}

/** Where the simulated rider starts before heading to the pickup (~1.2 km away). */
const riderStart = (p: LatLng): LatLng => ({ lat: p.lat - 0.0075, lng: p.lng + 0.0085 });

type Props = {
  lang: Locale;
  zones: Zone[];
  pickup: Zone;
  dropoff: Zone;
  vehicle: Vehicle;
  phase: Phase;
  approach: Value;
  progress: Value;
  /** Called when a zone dot is clicked (quote studio only). */
  onZoneClick?: (id: string) => void;
  labels: { pickup: string; dropoff: string; map: string };
};

type Layers = {
  map: L.Map;
  zoneMarkers: Map<string, L.Marker>;
  pickup: L.Marker;
  dropoff: L.Marker;
  glow: L.Polyline;
  dash: L.Polyline;
  done: L.Polyline;
  rider: L.Marker;
  radar: L.Marker;
};

export function RouteMap({ lang, zones, pickup, dropoff, vehicle, phase, approach, progress, onZoneClick, labels }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<Layers | null>(null);
  const pathsRef = useRef<{ route: Pt[]; approach: Pt[] }>({ route: [], approach: [] });
  const onZoneClickRef = useRef(onZoneClick);

  useEffect(() => {
    onZoneClickRef.current = onZoneClick;
  });

  // Create the map once.
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const map = L.map(el, {
      center: [25.16, 55.27],
      zoom: 11,
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile,
      zoomSnap: 0.25,
      attributionControl: false,
    });
    L.control.zoom({ position: lang === "ar" ? "topleft" : "topright" }).addTo(map);
    L.control.attribution({ position: lang === "ar" ? "bottomleft" : "bottomright", prefix: false }).addTo(map);
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxNativeZoom: 16, maxZoom: 18 }).addTo(map);

    const zoneMarkers = new Map<string, L.Marker>();
    for (const z of zones) {
      const name = z.name[lang];
      const marker = L.marker([z.lat, z.lng], {
        title: name,
        alt: name,
        riseOnHover: true,
        icon: L.divIcon({
          className: "zone-dot",
          html: `<span class="zone-dot__dot"></span><span class="zone-dot__label">${escapeHtml(name)}</span>`,
          // A 24px hit area (WCAG target size) around the 10px dot; the label overflows it.
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      })
        .on("click", () => onZoneClickRef.current?.(z.id))
        .addTo(map);
      zoneMarkers.set(z.id, marker);
    }

    const layers: Layers = {
      map,
      zoneMarkers,
      pickup: L.marker([0, 0], { icon: pinIcon("pickup", ""), zIndexOffset: 1000, keyboard: false, interactive: false }),
      dropoff: L.marker([0, 0], { icon: pinIcon("dropoff", ""), zIndexOffset: 1000, keyboard: false, interactive: false }),
      glow: L.polyline([], { color: "#8b5cf6", weight: 12, opacity: 0.25, interactive: false, lineCap: "round" }),
      dash: L.polyline([], {
        color: "#c4b5fd",
        weight: 3,
        opacity: 0.9,
        dashArray: "2 10",
        lineCap: "round",
        className: "route-dash",
        interactive: false,
      }),
      done: L.polyline([], { color: "#22d3ee", weight: 4.5, opacity: 1, lineCap: "round", interactive: false }),
      rider: L.marker([0, 0], { zIndexOffset: 2000, keyboard: false, interactive: false }),
      radar: L.marker([0, 0], {
        icon: L.divIcon({ className: "", html: '<div class="radar"><span></span><span></span><span></span></div>', iconSize: [160, 160], iconAnchor: [80, 80] }),
        keyboard: false,
        interactive: false,
      }),
    };
    layers.glow.addTo(map);
    layers.dash.addTo(map);
    layers.done.addTo(map);
    layers.pickup.addTo(map);
    layers.dropoff.addTo(map);
    layersRef.current = layers;

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      map.remove();
      layersRef.current = null;
    };
    // The map is created once; zone names and language never change on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pins, route and framing follow the selected places.
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;
    const route = arc(pickup, dropoff);
    const approachPath = arc(riderStart(pickup), pickup, 0.15, 40);
    pathsRef.current = { route, approach: approachPath };

    layers.pickup.setLatLng([pickup.lat, pickup.lng]).setIcon(pinIcon("pickup", labels.pickup));
    layers.dropoff.setLatLng([dropoff.lat, dropoff.lng]).setIcon(pinIcon("dropoff", labels.dropoff));
    layers.radar.setLatLng([pickup.lat, pickup.lng]);
    layers.glow.setLatLngs(route);
    layers.dash.setLatLngs(route);
    layers.done.setLatLngs([]);

    for (const [id, marker] of layers.zoneMarkers) {
      marker.getElement()?.classList.toggle("is-active", id === pickup.id || id === dropoff.id);
    }

    const small = layers.map.getSize().x < 640;
    layers.map.flyToBounds(L.latLngBounds([...route, ...approachPath]), {
      padding: small ? [50, 50] : [90, 90],
      maxZoom: 14,
      duration: 0.9,
    });
  }, [pickup, dropoff, labels.pickup, labels.dropoff]);

  // Rider icon matches the chosen vehicle.
  useEffect(() => {
    layersRef.current?.rider.setIcon(
      L.divIcon({ className: "", html: `<div class="rider-marker">${GLYPH[vehicle]}</div>`, iconSize: [40, 40], iconAnchor: [20, 20] }),
    );
  }, [vehicle]);

  // Show / hide the radar and the rider for each phase.
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;
    const { map, rider, radar, done } = layers;
    const { route, approach: approachPath } = pathsRef.current;

    if (phase === "searching") radar.addTo(map);
    else radar.remove();

    if (phase === "idle" || phase === "searching") {
      rider.remove();
      done.setLatLngs([]);
    } else {
      if (phase === "assigned") rider.setLatLng(along(approachPath, approach.get()).at);
      if (phase === "pickedUp") rider.setLatLng(along(route, progress.get()).at);
      if (phase === "delivered") {
        rider.setLatLng(route[route.length - 1]);
        done.setLatLngs(route);
      }
      rider.addTo(map);
    }
  }, [phase, approach, progress]);

  // Move the rider every frame while the values animate.
  useEffect(() => {
    const offApproach = approach.on("change", (v) => {
      layersRef.current?.rider.setLatLng(along(pathsRef.current.approach, v).at);
    });
    const offProgress = progress.on("change", (v) => {
      const layers = layersRef.current;
      if (!layers) return;
      const { at, upTo } = along(pathsRef.current.route, v);
      layers.rider.setLatLng(at);
      layers.done.setLatLngs(upTo);
    });
    return () => {
      offApproach();
      offProgress();
    };
  }, [approach, progress]);

  return <div ref={elRef} role="application" aria-label={labels.map} className="quote-map absolute inset-0 isolate" />;
}
