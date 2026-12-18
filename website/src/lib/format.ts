import { intlLocale, type Locale } from "@/i18n/config";

/** Replace `{name}` placeholders: fill("{n} km", { n: 4.2 }) → "4.2 km". */
export function fill(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

/**
 * Language-aware number and money formatting.
 * English: "AED 41" · Arabic: "41 د.إ.‏" (Latin digits, as is common in the UAE).
 */
export function makeFormat(locale: Locale) {
  const loc = intlLocale(locale);
  const money = (n: number, digits = 0) =>
    new Intl.NumberFormat(loc, {
      style: "currency",
      currency: "AED",
      currencyDisplay: locale === "ar" ? "symbol" : "code",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(n);
  const number = (n: number, digits = 0) =>
    new Intl.NumberFormat(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  return { money, number };
}
