import { ArrowRight, BadgeCheck, CircleCheck, Navigation, Star } from "lucide-react";
import Image from "next/image";
import type { Dictionary } from "@/i18n";
import { ButtonLink } from "@/components/ui/button-link";
import { WordRotator } from "@/components/ui/word-rotator";

/** Soft moving color fields behind the hero (gradients moved with transforms: no blur filters to repaint). */
/**
 * Background glows. The layer has a fixed height (`height`, sized to the section it sits in) instead of
 * stretching with its section: glows sized in % of a section that grows after first paint (web font swap,
 * a tracking result) move, and Lighthouse counts that as layout shift. The section clips the overflow.
 */
export function Aurora({ className = "", height = "h-[72rem] md:h-[80rem] lg:h-[52rem]" }: { className?: string; height?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 -z-10 ${height} ${className}`}>
      <div className="glow absolute -top-[20%] start-[-10%] h-[70%] w-[60%] animate-aurora [--glow-scale:1.7] [--glow:rgb(124_58_237/0.35)]" />
      <div className="glow absolute top-[5%] end-[-15%] h-[60%] w-[55%] animate-aurora [--glow-scale:1.75] [--glow:rgb(34_211_238/0.2)] [animation-delay:-6s]" />
      <div className="glow absolute bottom-[-25%] start-[20%] h-[60%] w-[60%] animate-aurora [--glow-scale:1.8] [--glow:rgb(232_121_249/0.15)] [animation-delay:-12s]" />
    </div>
  );
}

function FloatCard({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div className={`glass absolute z-10 rounded-2xl bg-night-800/85 px-4 py-3 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)] ${className}`}>
      {children}
    </div>
  );
}

export function Hero({ dict }: { dict: Dictionary["hero"] }) {
  return (
    <section id="top" className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-36 lg:pt-40 lg:pb-28">
      <Aurora />
      <div aria-hidden className="grid-bg absolute inset-0 -z-10" />

      <div className="container-x grid items-center gap-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
        <div className="text-center lg:text-start">
          {/* Entrance animations are CSS (`.hero-in` / `.hero-rise`): they play on first paint, before any JS. */}
          <div className="hero-in">
            <a
              href="#quote"
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1.5 ps-2 pe-4 text-sm text-white/75 transition hover:border-white/20 hover:text-white"
            >
              <span className="relative flex size-5 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/40" />
                <span className="size-2 rounded-full bg-emerald-400" />
              </span>
              {dict.badge}
              <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </a>
          </div>

          <h1 className="display mt-7 text-[2.75rem]/[1.04] font-semibold text-white sm:text-6xl/[1.02] lg:text-[4.6rem]/[1.0]">
            <span className="hero-rise block [--d:0.05s]">{dict.titleA}</span>
            <span className="hero-rise block [--d:0.12s]">
              <WordRotator words={dict.rotating} />
            </span>
          </h1>

          <p className="hero-in mx-auto mt-7 max-w-xl text-base/7 text-white/65 [--d:0.2s] sm:text-lg/8 lg:mx-0">{dict.subtitle}</p>

          <div className="hero-in [--d:0.28s]">
            <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
              <ButtonLink href="#quote" size="lg">
                {dict.ctaPrimary}
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </ButtonLink>
              <ButtonLink href="#download" size="lg" variant="secondary">
                {dict.ctaSecondary}
              </ButtonLink>
            </div>
          </div>

          <div className="hero-in [--d:0.36s]">
            <ul className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-white/55 lg:justify-start">
              {dict.trust.map((t) => (
                <li key={t} className="inline-flex items-center gap-2">
                  <CircleCheck className="size-4 text-aqua" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Visual */}
        <div className="hero-rise relative mx-auto w-full max-w-[640px] [--d:0.15s] [--rise:40px]">
          <div aria-hidden className="glow absolute inset-[8%] [--glow-scale:1.45] [--glow:rgb(124_58_237/0.3)]" />
          <div aria-hidden className="absolute inset-[2%] animate-spin-slow rounded-full border border-dashed border-white/10" />
          <div aria-hidden className="absolute inset-[16%] rounded-full border border-white/[0.06]" />

          <Image
            src="/images/welcome-hero.png"
            alt={dict.imageAlt}
            width={720}
            height={604}
            preload
            fetchPriority="high"
            sizes="(min-width: 1024px) 640px, 92vw"
            className="relative h-auto w-full drop-shadow-[0_40px_60px_rgba(76,29,149,0.55)]"
          />

          <FloatCard className="top-[4%] start-0 animate-float sm:start-[-4%]">
            <div className="flex items-center gap-3">
              <span className="relative flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700">
                <Navigation className="size-4.5 text-white" />
                <span className="absolute -top-0.5 -end-0.5 size-2.5 rounded-full border-2 border-night-900 bg-emerald-400" />
              </span>
              <div>
                <p className="text-xs text-white/55">{dict.riderOnWay}</p>
                <p className="text-sm font-semibold text-white">
                  {dict.arrivingIn} <span className="text-aqua tabular-nums">12</span> {dict.minutes}
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-brand-400 to-aqua" />
            </div>
          </FloatCard>

          <FloatCard className="end-0 bottom-[6%] animate-float [animation-delay:-3.5s] sm:end-[-3%]">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <BadgeCheck className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{dict.delivered}</p>
                <p className="text-xs text-white/55">{dict.route}</p>
              </div>
            </div>
          </FloatCard>

          <FloatCard className="bottom-[34%] start-[-2%] hidden animate-float [animation-delay:-1.8s] sm:block">
            <div className="flex items-center gap-1 text-amber-300">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className="size-3.5 fill-current" />
              ))}
              <span className="ms-1.5 text-sm font-semibold text-white">4.9</span>
            </div>
            <p className="mt-1 text-xs text-white/55">{dict.rating}</p>
          </FloatCard>
        </div>
      </div>
    </section>
  );
}
