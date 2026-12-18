import type { Locale } from "@/i18n/config";

/**
 * Turns a dictionary link into a real URL for the current page.
 * - "#section" stays an in-page link on the home page, and becomes "/en#section" on other pages.
 * - "/privacy" (a page path) gets the language prefix: "/en/privacy".
 */
export function localHref(lang: Locale, href: string, onHome: boolean) {
  if (href.startsWith("#")) return onHome ? href : `/${lang}${href}`;
  if (href.startsWith("/")) return `/${lang}${href}`;
  return href;
}
