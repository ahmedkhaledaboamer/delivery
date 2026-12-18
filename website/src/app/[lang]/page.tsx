import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { hasLocale } from "@/i18n/config";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { LeadDialogs } from "@/components/leads/lead-dialogs";
import { AppShowcase } from "@/components/sections/app-showcase";
import { Business } from "@/components/sections/business";
import { DownloadCta } from "@/components/sections/download-cta";
import { Faq } from "@/components/sections/faq";
import { Hero } from "@/components/sections/hero";
import { HowItWorks } from "@/components/sections/how-it-works";
import { QuoteSection } from "@/components/sections/quote/quote-section";
import { Riders } from "@/components/sections/riders";
import { Services } from "@/components/sections/services";
import { Stats } from "@/components/sections/stats";
import { Testimonials } from "@/components/sections/testimonials";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-white px-4 py-2 text-sm font-medium text-night-900 focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t.nav.skip}
      </a>
      <Navbar lang={lang} dict={t.nav} />
      <main id="main">
        {/* 1 */}
        <Hero dict={t.hero} />
        {/* 2 */}
        <Stats lang={lang} dict={t.stats} />
        {/* 3 */}
        <Services lang={lang} dict={t.services} />
        {/* 4 */}
        <HowItWorks dict={t.how} />
        {/* 5 */}
        <QuoteSection lang={lang} dict={t.quote} />
        {/* 6 */}
        <AppShowcase dict={t.app} ctaDict={t.cta} />
        {/* 7 */}
        <Business dict={t.business} />
        {/* 8 */}
        <Riders lang={lang} dict={t.riders} />
        {/* 9 */}
        <Testimonials dict={t.reviews} />
        {/* 10 */}
        <Faq lang={lang} dict={t.faq} />
        <DownloadCta dict={t.cta} />
      </main>
      <Footer lang={lang} dict={t.footer} nav={t.nav} />
      <LeadDialogs lang={lang} dict={t.leads} />
    </>
  );
}
