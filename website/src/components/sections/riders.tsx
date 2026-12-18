import { ArrowRight, CircleCheck, Clock, HandCoins, Route, TrendingUp, Wallet } from "lucide-react";
import Image from "next/image";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { makeFormat } from "@/lib/format";
import { LEAD_HASH } from "@/lib/leads";
import { ButtonLink } from "@/components/ui/button-link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

const PERK_ICONS = [Clock, Wallet, HandCoins, Route];

export function Riders({ lang, dict }: { lang: Locale; dict: Dictionary["riders"] }) {
  const f = makeFormat(lang);
  return (
    <section id="riders" aria-labelledby="riders-title" className="cv-auto relative py-24 [--cv-h:1300px] sm:py-32 lg:[--cv-h:900px]">
      <div className="container-x grid items-center gap-16 lg:grid-cols-2 lg:gap-20">
        {/* Visual */}
        <Reveal y={50} className="relative order-2 mx-auto w-full max-w-[560px] lg:order-1">
          <div aria-hidden className="glow absolute inset-[10%] [--glow-scale:1.45] [--glow:rgb(104_84_236/0.36)]" />
          <div aria-hidden className="absolute inset-[4%] animate-spin-slow rounded-full border border-dashed border-white/10" />
          <div aria-hidden className="absolute inset-[18%] rounded-full border border-white/[0.07] bg-white/[0.02]" />
          <Image
            src="/images/scooter.png"
            alt={dict.imageAlt}
            width={720}
            height={480}
            sizes="(min-width: 1024px) 560px, 90vw"
            className="relative h-auto w-full drop-shadow-[0_40px_50px_rgba(0,0,0,0.6)]"
          />

          <div className="glass absolute -top-6 end-0 w-56 animate-float rounded-3xl bg-night-800/85 p-4 shadow-2xl sm:end-[-2%]">
            <div className="flex items-center justify-between text-xs text-white/55">
              {dict.card.week}
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <TrendingUp className="size-3" />
                <span dir="ltr">+18%</span>
              </span>
            </div>
            <p className="display mt-2 text-3xl font-semibold text-white tabular-nums">{f.money(dict.card.amount)}</p>
            <p className="mt-0.5 text-xs text-white/50">{dict.card.deliveries}</p>
            <div className="mt-3 flex h-10 items-end gap-1" aria-hidden>
              {[40, 65, 50, 80, 70, 95, 60].map((h, i) => (
                <span key={i} className="flex-1 rounded-sm bg-gradient-to-t from-brand-500/50 to-aqua/80" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>

          <div className="glass absolute bottom-[4%] start-0 inline-flex animate-float items-center gap-3 rounded-full bg-night-800/85 py-2 ps-2 pe-4 shadow-2xl [animation-delay:-3s]">
            <span className="flex h-6 w-11 items-center rounded-full bg-emerald-500 p-0.5">
              <span className="ms-auto size-5 rounded-full bg-white shadow" />
            </span>
            <span className="text-sm font-medium text-white">{dict.card.online}</span>
          </div>
        </Reveal>

        {/* Copy */}
        <div className="order-1 lg:order-2">
          <SectionHeading id="riders-title" align="start" eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.subtitle} />

          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {dict.perks.map((p, i) => {
              const Icon = PERK_ICONS[i];
              return (
                <Reveal as="li" key={p.title} delay={i * 0.06} className="glass rounded-2xl p-4">
                  <Icon className="size-5 text-aqua" />
                  <h3 className="mt-3 font-semibold text-white">{p.title}</h3>
                  <p className="mt-1 text-sm text-white/55">{p.body}</p>
                </Reveal>
              );
            })}
          </ul>

          <Reveal delay={0.15} className="mt-8">
            <h3 className="text-sm font-medium text-white/70">{dict.needTitle}</h3>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {dict.needs.map((n) => (
                <li key={n} className="flex items-center gap-2.5 text-sm text-white/60">
                  <CircleCheck className="size-4 shrink-0 text-brand-300" />
                  {n}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.2} className="mt-10">
            <ButtonLink href={LEAD_HASH.rider} size="lg">
              {dict.cta}
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </ButtonLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
