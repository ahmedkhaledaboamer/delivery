import type { Zone } from "./types";

/**
 * Dubai service zones (also the seed for Settings → Zones). Kept out of seed.ts so the fake API can look
 * zones up synchronously before the sample data has been generated.
 */
export const ZONES: Zone[] = [
  { id: "marina", name: { en: "Dubai Marina", ar: "دبي مارينا" }, active: true, lat: 25.0805, lng: 55.1403 },
  { id: "jlt", name: { en: "JLT", ar: "أبراج بحيرات جميرا" }, active: true, lat: 25.0693, lng: 55.1413 },
  { id: "palm", name: { en: "Palm Jumeirah", ar: "نخلة جميرا" }, active: true, lat: 25.1124, lng: 55.139 },
  { id: "barsha", name: { en: "Al Barsha", ar: "البرشاء" }, active: true, lat: 25.1136, lng: 55.2003 },
  { id: "jvc", name: { en: "JVC", ar: "قرية جميرا الدائرية" }, active: true, lat: 25.059, lng: 55.209 },
  { id: "quoz", name: { en: "Al Quoz", ar: "القوز" }, active: true, lat: 25.153, lng: 55.229 },
  { id: "jumeirah", name: { en: "Jumeirah", ar: "جميرا" }, active: true, lat: 25.209, lng: 55.252 },
  { id: "downtown", name: { en: "Downtown Dubai", ar: "وسط مدينة دبي" }, active: true, lat: 25.1972, lng: 55.2744 },
  { id: "business-bay", name: { en: "Business Bay", ar: "الخليج التجاري" }, active: true, lat: 25.185, lng: 55.265 },
  { id: "difc", name: { en: "DIFC", ar: "مركز دبي المالي" }, active: true, lat: 25.212, lng: 55.282 },
  { id: "karama", name: { en: "Al Karama", ar: "الكرامة" }, active: true, lat: 25.24, lng: 55.303 },
  { id: "bur-dubai", name: { en: "Bur Dubai", ar: "بر دبي" }, active: true, lat: 25.256, lng: 55.297 },
  { id: "deira", name: { en: "Deira", ar: "ديرة" }, active: true, lat: 25.271, lng: 55.324 },
  { id: "festival", name: { en: "Festival City", ar: "دبي فستيفال سيتي" }, active: true, lat: 25.222, lng: 55.353 },
  { id: "mirdif", name: { en: "Mirdif", ar: "مردف" }, active: true, lat: 25.22, lng: 55.42 },
  { id: "silicon-oasis", name: { en: "Silicon Oasis", ar: "واحة دبي للسيليكون" }, active: true, lat: 25.118, lng: 55.38 },
];

/** Straight-line distance in km. */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
