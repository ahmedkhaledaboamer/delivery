import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { LEGAL_UPDATED, SITE_URL } from "@/lib/site";

type Entry = MetadataRoute.Sitemap[number];

/** Every public page, in both languages (path without the language prefix). */
const PAGES: { path: string; priority: number; changeFrequency: Entry["changeFrequency"]; lastModified?: string }[] = [
  { path: "", priority: 1, changeFrequency: "weekly" },
  { path: "/track", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly", lastModified: LEGAL_UPDATED },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly", lastModified: LEGAL_UPDATED },
];

/** /sitemap.xml — dates are constants (no clock), so it is prerendered at build time. */
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(({ path, ...rest }) =>
    locales.map((lang) => ({
      url: `${SITE_URL}/${lang}${path}`,
      ...rest,
      alternates: {
        languages: {
          en: `${SITE_URL}/en${path}`,
          ar: `${SITE_URL}/ar${path}`,
          "x-default": `${SITE_URL}/en${path}`,
        },
      },
    })),
  );
}
