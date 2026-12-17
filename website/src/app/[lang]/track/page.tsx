import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDictionary } from "@/i18n";
import { hasLocale } from "@/i18n/config";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { SubPage } from "@/components/layout/sub-page";
import { Aurora } from "@/components/sections/hero";
import { TrackFallback, TrackView } from "@/components/track/track-view";
import { Eyebrow } from "@/components/ui/section-heading";

export async function generateMetadata({ params }: PageProps<"/[lang]/track">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { track } = getDictionary(lang);
  return pageMetadata(lang, "/track", track.metaTitle, track.metaDescription);
}

/**
 * Public order tracking (e.g. the link a recipient gets by SMS): /en/track?code=APX-10428.
 * The page is prerendered; the part that reads ?code= renders in the browser (inside Suspense).
 * Data comes from src/lib/tracking.ts — demo orders until the API is connected.
 */
export default async function TrackPage({ params }: PageProps<"/[lang]/track">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <SubPage lang={lang} t={t} path="/track">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd(lang, "/track", t.nav.track) }} />
      <section id="top" className="relative isolate overflow-hidden pt-32 pb-24 sm:pt-40 sm:pb-32">
        <Aurora className="opacity-70" height="h-[36rem] md:h-[41rem]" />
        <div aria-hidden className="grid-bg absolute inset-0 -z-10" />
        <div className="container-x">
          <header className="mx-auto max-w-2xl text-center">
            <Eyebrow>{t.track.eyebrow}</Eyebrow>
            <h1 className="display mt-5 text-4xl/[1.08] font-semibold text-white sm:text-6xl/[1.04]">{t.track.title}</h1>
            <p className="mt-5 text-base/7 text-white/60 sm:text-lg/8">{t.track.subtitle}</p>
          </header>
          <Suspense fallback={<TrackFallback lang={lang} dict={t.track} />}>
            <TrackView lang={lang} dict={t.track} />
          </Suspense>
        </div>
      </section>
    </SubPage>
  );
}
