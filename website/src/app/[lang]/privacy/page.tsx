import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { hasLocale } from "@/i18n/config";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/legal/legal-page";
import { SubPage } from "@/components/layout/sub-page";

// Keep this path stable: the app store listings link to it.
export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { legal } = getDictionary(lang);
  return pageMetadata(lang, "/privacy", `${legal.privacy.title} — APEX AORA`, legal.privacy.metaDescription);
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <SubPage lang={lang} t={t} path="/privacy">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd(lang, "/privacy", t.legal.privacy.title) }} />
      <LegalPage lang={lang} legal={t.legal} doc={t.legal.privacy} />
    </SubPage>
  );
}
