import { Headset, Mail, MessageCircle, Phone, Plus } from "lucide-react";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { fill, makeFormat } from "@/lib/format";
import { BASE_FEE, CANCELLATION_FEE, MINIMUM_FEE, PER_KM_FEE } from "@/lib/pricing";
import { jsonLdString } from "@/lib/seo";
import { CONTACT } from "@/lib/site";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

export function Faq({ lang, dict }: { lang: Locale; dict: Dictionary["faq"] }) {
  const f = makeFormat(lang);
  // Prices in the answers come from the pricing rules, so the copy never drifts from the app.
  const prices = {
    motoBase: f.money(BASE_FEE.motorcycle),
    motoKm: f.money(PER_KM_FEE.motorcycle),
    carBase: f.money(BASE_FEE.car),
    carKm: f.money(PER_KM_FEE.car),
    min: f.money(MINIMUM_FEE),
    cancel: f.money(CANCELLATION_FEE),
  };
  const items = dict.items.map((item) => ({ q: item.q, a: fill(item.a, prices) }));
  // FAQPage structured data: the same questions and answers as on the page.
  const faqLd = jsonLdString({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  });
  return (
    <section id="faq" aria-labelledby="faq-title" className="cv-auto relative py-24 [--cv-h:1300px] sm:py-32 lg:[--cv-h:900px]">
      <div className="container-x grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading id="faq-title" align="start" eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.subtitle} />

          <Reveal delay={0.15} className="mt-10">
            <div id="contact" className="ring-gradient overflow-hidden rounded-3xl bg-night-800/70 p-6">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-aqua text-white">
                <Headset className="size-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-white">{dict.contactTitle}</h3>
              <p className="mt-1.5 text-sm/6 text-white/55">{dict.contactBody}</p>
              <ul className="mt-5 grid gap-2 text-sm">
                <li>
                  <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 rounded-xl px-1 py-1.5 text-white/75 transition hover:text-white">
                    <Phone className="size-4 text-brand-300" />
                    <span dir="ltr">{CONTACT.phone}</span>
                  </a>
                </li>
                <li>
                  <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-3 rounded-xl px-1 py-1.5 text-white/75 transition hover:text-white">
                    <Mail className="size-4 text-brand-300" />
                    <span dir="ltr">{CONTACT.email}</span>
                  </a>
                </li>
              </ul>
              <a
                href={CONTACT.whatsapp}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-night-900 transition hover:bg-brand-100"
              >
                <MessageCircle className="size-4" />
                {dict.contactCta}
              </a>
            </div>
          </Reveal>
        </div>

        <div className="grid gap-3">
          {items.map((item, i) => (
            <Reveal key={item.q} delay={i * 0.04}>
              <details
                name="faq"
                open={i === 0}
                className="faq-item group glass rounded-2xl transition-colors open:border-white/20 open:bg-white/[0.06]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-2xl p-5 text-start text-[15px] font-medium text-white sm:p-6 sm:text-base">
                  {item.q}
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 transition duration-300 group-open:rotate-45 group-open:border-transparent group-open:bg-white group-open:text-night-900">
                    <Plus className="size-4" />
                  </span>
                </summary>
                <p className="px-5 pb-6 text-[15px]/7 text-white/60 sm:px-6">{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqLd }} />
    </section>
  );
}
