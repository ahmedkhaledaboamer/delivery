import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Readex_Pro } from "next/font/google";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { dirOf, hasLocale, locales } from "@/i18n/config";
import { jsonLdString, pageMetadata } from "@/lib/seo";
import { CONTACT, SITE_URL, SOCIAL } from "@/lib/site";
import { PageEffects } from "@/components/ui/page-effects";
import "../globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
// Only order codes and timestamps use the mono face: don't make the browser fetch it ahead of the page text.
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false });
// The Arabic pages' font (globals.css). Only its Arabic file is preloaded (23 KB): without it the Arabic text first
// paints in a fallback and reflows when Readex arrives. Its Latin file still loads on demand, on Arabic pages only.
const readex = Readex_Pro({ variable: "--font-readex", subsets: ["arabic"] });

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { meta } = getDictionary(lang);
  return {
    // The home page's tags; the other pages replace them with their own (src/lib/seo.ts).
    ...pageMetadata(lang, "", meta.title, meta.description),
    metadataBase: new URL(SITE_URL),
    applicationName: "APEX AORA",
    icons: {
      icon: [{ url: "/favicon.png", sizes: "48x48", type: "image/png" }],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
    formatDetection: { telephone: false },
  };
}

/** Structured data for search engines: who we are and what we offer (schema.org). */
function jsonLd(lang: "en" | "ar", description: string) {
  const org = `${SITE_URL}/#organization`;
  const sameAs = Object.values(SOCIAL).filter((url) => url.startsWith("http"));
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": org,
        name: "APEX AORA",
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        ...(sameAs.length ? { sameAs } : {}),
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          telephone: CONTACT.phone.replace(/\s/g, ""),
          email: CONTACT.email,
          areaServed: "AE",
          availableLanguage: ["en", "ar"],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "APEX AORA",
        inLanguage: lang,
        publisher: { "@id": org },
      },
      {
        "@type": "Service",
        name: lang === "ar" ? "توصيل الطرود عند الطلب" : "On-demand parcel delivery",
        serviceType: "Courier and delivery service",
        description,
        provider: { "@id": org },
        areaServed: { "@type": "City", name: "Dubai", containedInPlace: { "@type": "Country", name: "United Arab Emirates" } },
      },
    ],
  };
  return jsonLdString(data);
}

const REVEAL_FAILSAFE =
  'setTimeout(function(){var d=document.documentElement;d.classList.contains("effects-ready")||d.classList.add("reveal-all")},4000)';

export const viewport: Viewport = {
  themeColor: "#05030c",
  colorScheme: "dark",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${geist.variable} ${geistMono.variable} ${readex.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="font-sans">
        {/* Scroll-reveal failsafe (globals.css): if the page script hasn't started after 4 s, show everything. */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_FAILSAFE }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(lang, getDictionary(lang).meta.description) }} />
        {children}
        <PageEffects />
      </body>
    </html>
  );
}
