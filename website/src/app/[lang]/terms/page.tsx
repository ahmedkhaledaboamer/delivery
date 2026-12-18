import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { hasLocale } from "@/i18n/config";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/legal/legal-page";
import { SubPage } from "@/components/layout/sub-page";

// Keep this path stable: the app store listings link to it.
export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { legal } = getDictionary(lang);
  return pageMetadata(lang, "/terms", `${legal.terms.title} — APEX AORA`, legal.terms.metaDescription);
}

export default async function TermsPage({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <SubPage lang={lang} t={t} path="/terms">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd(lang, "/terms", t.legal.terms.title) }} />
      <LegalPage lang={lang} legal={t.legal} doc={t.legal.terms} />
    </SubPage>
  );
}
