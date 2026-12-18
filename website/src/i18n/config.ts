export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];

/** Used when the browser sends no supported language. */
export const defaultLocale: Locale = "en";

/** Remembers the language the visitor picked with the switcher (read by `src/proxy.ts`). */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function hasLocale(value: string | null | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

export const dirOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** Intl locale for numbers and money. `ar-AE` keeps Latin digits, like the mobile app and dashboard. */
export const intlLocale = (locale: Locale) => (locale === "ar" ? "ar-AE" : "en-AE");
