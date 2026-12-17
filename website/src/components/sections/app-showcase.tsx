import { Banknote, CalendarClock, ChevronLeft, Headset, Languages, Phone, Radar, Star, Wallet } from "lucide-react";
import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { StoreButtons } from "@/components/ui/store-buttons";

const FEATURE_ICONS = [Radar, Banknote, Wallet, CalendarClock, Headset, Languages];

function Feature({ icon: Icon, title, body, delay }: { icon: typeof Radar; title: string; body: string; delay: number }) {
  return (
    <Reveal delay={delay} className="glass flex gap-4 rounded-3xl p-5 transition duration-500 hover:border-white/20">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/35 to-aqua/20 text-white ring-1 ring-white/10">
        <Icon className="size-5" />
      </span>
      <div>
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="mt-1 text-sm/6 text-white/55">{body}</p>
      </div>
    </Reveal>
  );
}

/** A phone with the app's live tracking screen, drawn in HTML/SVG (the rider moves along the route). */
function PhoneMockup({ dict }: { dict: Dictionary["app"]["phone"] }) {
  const step = 2; // "On the way"
  return (
    <div className="relative mx-auto w-[300px] shrink-0">
      <div aria-hidden className="glow absolute -inset-10 [--glow-scale:1.4] [--glow:rgb(124_58_237/0.3)]" />
      <div className="relative rounded-[52px] border border-white/15 bg-gradient-to-b from-night-600 to-night-800 p-2.5 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.15)]">
        <div className="relative h-[610px] overflow-hidden rounded-[44px] bg-night-900">
          {/* Status bar + dynamic island */}
          <div className="relative z-10 flex items-center justify-between px-7 pt-3.5 text-[11px] font-semibold text-white" dir="ltr">
            <span>9:41</span>
            <span className="absolute start-1/2 top-2.5 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
            <span className="flex items-center gap-1">
              <span className="flex items-end gap-px">
                {[3, 5, 7, 9].map((h) => (
                  <span key={h} className="w-[3px] rounded-sm bg-white" style={{ height: h }} />
                ))}
              </span>
              <span className="ms-1 h-2.5 w-5 rounded-[3px] border border-white/80 p-px">
                <span className="block h-full w-3/4 rounded-[1px] bg-white" />
              </span>
            </span>
          </div>

          {/* Header */}
          <div className="relative z-10 mt-4 flex items-center justify-between px-4">
            <span className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
              <ChevronLeft className="size-4 rtl:rotate-180" />
            </span>
            <span className="text-[13px] font-semibold text-white">{dict.order}</span>
            <span className="flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-1 text-[9px] font-bold tracking-wider text-rose-300">
              <span className="size-1.5 animate-blink rounded-full bg-rose-400" />
              {dict.live}
            </span>
          </div>

          {/* Map */}
          <div className="absolute inset-x-0 top-0 h-[360px]">
            <svg viewBox="0 0 300 360" className="h-full w-full" aria-hidden data-smil="">
              <defs>
                <linearGradient id="phone-route" x1="0" x2="1" y1="1" y2="0">
                  <stop offset="0" stopColor="#a78bfa" />
                  <stop offset="1" stopColor="#22d3ee" />
                </linearGradient>
                <radialGradient id="phone-fade" cx="0.5" cy="0.4" r="0.7">
                  <stop offset="0.55" stopColor="#0a0618" stopOpacity="0" />
                  <stop offset="1" stopColor="#0a0618" />
                </radialGradient>
              </defs>
              <rect width="300" height="360" fill="#120b2b" />
              {/* blocks */}
              {[
                [20, 90, 70, 50], [110, 80, 60, 70], [190, 100, 90, 40], [30, 170, 50, 80], [100, 180, 80, 40],
                [200, 170, 70, 70], [40, 280, 90, 50], [150, 260, 60, 60], [230, 270, 60, 50],
              ].map(([x, y, w, h], i) => (
                <rect key={i} x={x} y={y} width={w} height={h} rx="6" fill="#1b1240" />
              ))}
              {/* roads */}
              <g stroke="#2a1d5c" strokeWidth="7" fill="none" strokeLinecap="round">
                <path d="M0 160 H300" />
                <path d="M0 250 C 80 240, 160 255, 300 240" />
                <path d="M95 60 V360" />
                <path d="M185 60 C 190 160, 175 250, 215 360" />
              </g>
              <path id="phone-path" d="M60 310 C 70 250, 95 230, 120 200 S 170 150, 185 130 S 230 95, 245 85" fill="none" />
              <path
                d="M60 310 C 70 250, 95 230, 120 200 S 170 150, 185 130 S 230 95, 245 85"
                fill="none"
                stroke="url(#phone-route)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="1 9"
              />
              <path
                d="M60 310 C 70 250, 95 230, 120 200 S 170 150, 185 130 S 230 95, 245 85"
                fill="none"
                stroke="url(#phone-route)"
                strokeWidth="10"
                strokeOpacity="0.18"
                strokeLinecap="round"
              />
              {/* pickup + drop-off */}
              <circle cx="60" cy="310" r="9" fill="#8b5cf6" stroke="white" strokeWidth="2.5" />
              <circle cx="245" cy="85" r="16" fill="#22d3ee" opacity="0.25">
                <animate attributeName="r" values="10;20;10" dur="2s" repeatCount="indefinite" />
              </circle>
              <circle cx="245" cy="85" r="9" fill="#22d3ee" stroke="white" strokeWidth="2.5" />
              {/* rider */}
              <g>
                <circle r="13" fill="#e879f9" opacity="0.3" />
                <circle r="8" fill="#a855f7" stroke="white" strokeWidth="2.5" />
                <animateMotion dur="7s" repeatCount="indefinite" rotate="0" keyPoints="0;1" keyTimes="0;1" calcMode="linear">
                  <mpath href="#phone-path" />
                </animateMotion>
              </g>
              <rect width="300" height="360" fill="url(#phone-fade)" />
            </svg>
          </div>

          {/* Bottom sheet */}
          <div className="absolute inset-x-0 bottom-0 rounded-t-[28px] border-t border-white/10 bg-night-800/95 p-4 pb-6">
            <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-white/20" />
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[15px] font-semibold text-white">{dict.onTheWay}</p>
                <p className="mt-0.5 text-[11px] text-white/50">{dict.arriving}</p>
              </div>
              <p className="display text-3xl font-semibold text-white tabular-nums">
                12<span className="ms-1 text-sm font-medium text-white/50">{dict.min}</span>
              </p>
            </div>

            <ol className="mt-4 grid grid-cols-4 gap-1.5">
              {dict.steps.map((s, i) => (
                <li key={s}>
                  <span
                    className={cn(
                      "block h-1 rounded-full",
                      i < step ? "bg-aqua" : i === step ? "animate-blink bg-gradient-to-r from-aqua to-brand-400" : "bg-white/10",
                    )}
                  />
                  <span className={cn("mt-1.5 block text-[9px]", i <= step ? "text-white/75" : "text-white/30")}>{s}</span>
                </li>
              ))}
            </ol>

            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.05] p-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-aqua text-sm font-bold text-night-900">
                KM
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap text-white">
                  {dict.rider}
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-300">
                    <Star className="size-3 fill-current" />
                    4.9
                  </span>
                </p>
                <p className="truncate text-[11px] text-white/50">{dict.vehicle}</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-full bg-emerald-500 text-white" title={dict.call}>
                <Phone className="size-4" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShowcase({ dict, ctaDict }: { dict: Dictionary["app"]; ctaDict: Dictionary["cta"] }) {
  const left = dict.features.slice(0, 3);
  const right = dict.features.slice(3);
  return (
    <section id="app" aria-labelledby="app-title" className="cv-auto relative overflow-hidden py-24 [--cv-h:1700px] sm:py-32 lg:[--cv-h:1100px]">
      <div className="container-x">
        <SectionHeading id="app-title" eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.subtitle} />

        <div className="mt-16 grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr] lg:gap-10">
          <div className="order-2 grid gap-4 sm:grid-cols-2 lg:order-1 lg:grid-cols-1">
            {left.map((feat, i) => (
              <Feature key={feat.title} icon={FEATURE_ICONS[i]} {...feat} delay={i * 0.08} />
            ))}
          </div>
          <Reveal y={50} className="order-1 lg:order-2">
            <PhoneMockup dict={dict.phone} />
          </Reveal>
          <div className="order-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {right.map((feat, i) => (
              <Feature key={feat.title} icon={FEATURE_ICONS[i + 3]} {...feat} delay={i * 0.08 + 0.1} />
            ))}
          </div>
        </div>

        <Reveal className="mt-14 flex justify-center">
          <StoreButtons dict={ctaDict} />
        </Reveal>
      </div>
    </section>
  );
}
