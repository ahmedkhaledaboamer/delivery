/**
 * Site-wide settings. Replace the placeholder links before launch.
 */
/** Production origin, without a trailing slash (canonical links, sitemap, Open Graph). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// TODO: real store listings once the app is published.
export const APP_STORE_URL = "#download";
export const PLAY_STORE_URL = "#download";

// TODO: real contact channels and social profiles.
export const CONTACT = {
  phone: "+971 4 000 0000",
  email: "hello@example.com",
  whatsapp: "#",
};
export const SOCIAL = { instagram: "#", x: "#", linkedin: "#" };

/** Shown in the footer. A constant on purpose: the page is prerendered, so it can't read the clock. */
export const COPYRIGHT_YEAR = 2026;

/** "Last updated" date of the privacy policy and terms (YYYY-MM-DD). Change it whenever their text changes. */
export const LEGAL_UPDATED = "2026-12-16";
