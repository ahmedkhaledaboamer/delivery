import type { LatLng } from "./pricing";

/** Dubai areas — same list and coordinates as the dashboard (dashboard/src/api/seed.ts). */
export type Zone = LatLng & { id: string; name: { en: string; ar: string } };

export const ZONES: Zone[] = [
  { id: "marina", name: { en: "Dubai Marina", ar: "دبي مارينا" }, lat: 25.0805, lng: 55.1403 },
  { id: "jlt", name: { en: "JLT", ar: "أبراج بحيرات جميرا" }, lat: 25.0693, lng: 55.1413 },
  { id: "palm", name: { en: "Palm Jumeirah", ar: "نخلة جميرا" }, lat: 25.1124, lng: 55.139 },
  { id: "barsha", name: { en: "Al Barsha", ar: "البرشاء" }, lat: 25.1136, lng: 55.2003 },
  { id: "jvc", name: { en: "JVC", ar: "قرية جميرا الدائرية" }, lat: 25.059, lng: 55.209 },
  { id: "quoz", name: { en: "Al Quoz", ar: "القوز" }, lat: 25.153, lng: 55.229 },
  { id: "jumeirah", name: { en: "Jumeirah", ar: "جميرا" }, lat: 25.209, lng: 55.252 },
  { id: "downtown", name: { en: "Downtown Dubai", ar: "وسط مدينة دبي" }, lat: 25.1972, lng: 55.2744 },
  { id: "business-bay", name: { en: "Business Bay", ar: "الخليج التجاري" }, lat: 25.185, lng: 55.265 },
  { id: "difc", name: { en: "DIFC", ar: "مركز دبي المالي" }, lat: 25.212, lng: 55.282 },
  { id: "karama", name: { en: "Al Karama", ar: "الكرامة" }, lat: 25.24, lng: 55.303 },
  { id: "bur-dubai", name: { en: "Bur Dubai", ar: "بر دبي" }, lat: 25.256, lng: 55.297 },
  { id: "deira", name: { en: "Deira", ar: "ديرة" }, lat: 25.271, lng: 55.324 },
  { id: "festival", name: { en: "Festival City", ar: "دبي فستيفال سيتي" }, lat: 25.222, lng: 55.353 },
  { id: "mirdif", name: { en: "Mirdif", ar: "مردف" }, lat: 25.22, lng: 55.42 },
  { id: "silicon-oasis", name: { en: "Silicon Oasis", ar: "واحة دبي للسيليكون" }, lat: 25.118, lng: 55.38 },
];

export const zoneById = (id: string) => ZONES.find((z) => z.id === id) ?? ZONES[0];
