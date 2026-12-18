import { Bike, CarFront, ShoppingBag, Zap } from "lucide-react";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { fill, makeFormat } from "@/lib/format";
import { BASE_FEE, CANCELLATION_FEE, MINIMUM_FEE, PER_KM_FEE, PERSONAL_SHOPPING_FEE } from "@/lib/pricing";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { QuoteStudio } from "./quote-studio";

/** Section 5 — the signature feature: live price + delivery simulation on a real Dubai map. */
export function QuoteSection({ lang, dict }: { lang: Locale; dict: Dictionary["quote"] }) {
  const f = makeFormat(lang);
  const rates = [
    {
      icon: Bike,
      label: dict.rates.motorcycle,
      value: f.money(BASE_FEE.motorcycle),
      sub: fill(dict.rates.perKm, { rate: f.money(PER_KM_FEE.motorcycle) }),
    },
    {
      icon: CarFront,
      label: dict.rates.car,
      value: f.money(BASE_FEE.car),
      sub: fill(dict.rates.perKm, { rate: f.money(PER_KM_FEE.car) }),
    },
    { icon: Zap, label: dict.rates.express, value: dict.rates.expressValue, sub: "" },
    {
      icon: ShoppingBag,
      label: dict.rates.shopping,
      value: fill(dict.rates.shoppingValue, { fee: f.money(PERSONAL_SHOPPING_FEE) }),
      sub: "",
    },
  ];

  return (
    <section id="quote" aria-labelledby="quote-title" className="cv-auto relative py-24 [--cv-h:1900px] sm:py-32 lg:[--cv-h:1300px]">
      <div aria-hidden className="glow absolute inset-x-0 top-40 -z-10 mx-auto h-[500px] max-w-5xl [--glow-scale:1.6] [--glow:rgb(124_58_237/0.2)]" />
      <div className="container-x">
        <SectionHeading id="quote-title" eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.subtitle} />

        <Reveal delay={0.1} y={40} className="mt-14">
          <QuoteStudio lang={lang} dict={dict} />
        </Reveal>

        <Reveal delay={0.1} className="mt-6">
          <h3 className="sr-only">{dict.rates.title}</h3>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {rates.map((r) => (
              <li key={r.label} className="glass flex items-center gap-3 rounded-2xl p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-brand-200">
                  <r.icon className="size-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-white/50">{r.label}</p>
                  <p className="text-sm font-semibold text-white">
                    {r.value} {r.sub && <span className="font-normal text-white/55">{r.sub}</span>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-center text-xs/5 text-white/55">
            {fill(dict.rates.note, { min: f.money(MINIMUM_FEE), cancel: f.money(CANCELLATION_FEE) })}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
