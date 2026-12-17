import { ArrowRight, Banknote, Layers, LayoutDashboard, TrendingUp } from "lucide-react";
import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/cn";
import { LEAD_HASH } from "@/lib/leads";
import { ButtonLink } from "@/components/ui/button-link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { BusinessBars } from "./business-bars";

const POINT_ICONS = [Layers, Banknote, LayoutDashboard, TrendingUp];
const TONES: Record<string, string> = {
  brand: "bg-brand-500/15 text-brand-200 ring-brand-400/25",
  success: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/25",
  info: "bg-sky-500/15 text-sky-300 ring-sky-400/25",
  warning: "bg-amber-500/15 text-amber-300 ring-amber-400/25",
};

function DashboardMockup({ dict }: { dict: Dictionary["business"]["dashboard"] }) {
  return (
    <div className="ring-gradient relative rounded-[28px] bg-night-800/90 p-2 shadow-[0_40px_100px_-30px_rgba(76,29,149,0.7)]">
      <div className="rounded-[22px] bg-night-900 p-5">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5" dir="ltr">
            <span className="size-2.5 rounded-full bg-rose-400/80" />
            <span className="size-2.5 rounded-full bg-amber-300/80" />
            <span className="size-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <p className="text-xs font-medium text-white/60">{dict.title}</p>
          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
            <span className="size-1.5 animate-blink rounded-full bg-emerald-400" />
            {dict.live}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {dict.kpis.map((k) => (
            <div key={k.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
              <p className="text-[11px] text-white/50">{k.label}</p>
              <p className="display mt-1 text-xl font-semibold text-white tabular-nums sm:text-2xl">{k.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
          <p className="mb-3 text-[11px] text-white/50">{dict.chart}</p>
          <BusinessBars />
        </div>

        <div className="mt-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-2">
          <p className="px-2 pt-1.5 pb-2 text-[11px] text-white/50">{dict.recent}</p>
          <ul className="grid gap-1">
            {dict.rows.map((r) => (
              <li key={r.code} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.04]">
                <span className="font-mono text-[11px] text-white/55" dir="ltr">
                  {r.code}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] text-white/85">{r.place}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium ring-1", TONES[r.tone])}>{r.status}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function Business({ dict }: { dict: Dictionary["business"] }) {
  return (
    <section id="business" aria-labelledby="business-title" className="cv-auto relative py-24 [--cv-h:1400px] sm:py-32 lg:[--cv-h:900px]">
      <div aria-hidden className="glow absolute end-0 top-1/4 -z-10 h-96 w-1/2 [--glow-scale:1.8] [--glow:rgb(79_70_229/0.16)]" />
      <div className="container-x grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHeading id="business-title" align="start" eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.subtitle} />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2">
            {dict.points.map((p, i) => {
              const Icon = POINT_ICONS[i];
              return (
                <Reveal as="li" key={p.title} delay={i * 0.07} className="flex gap-3.5">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-brand-200 ring-1 ring-white/10">
                    <Icon className="size-4.5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-white">{p.title}</h3>
                    <p className="mt-1 text-sm/6 text-white/55">{p.body}</p>
                  </div>
                </Reveal>
              );
            })}
          </ul>
          <Reveal delay={0.2} className="mt-10">
            <ButtonLink href={LEAD_HASH.business} size="lg">
              {dict.cta}
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </ButtonLink>
          </Reveal>
        </div>
        <Reveal y={50} delay={0.1}>
          <DashboardMockup dict={dict.dashboard} />
        </Reveal>
      </div>
    </section>
  );
}
