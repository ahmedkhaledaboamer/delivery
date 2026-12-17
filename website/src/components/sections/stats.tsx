import { MapPin } from "lucide-react";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { ZONES } from "@/lib/zones";
import { Counter } from "@/components/ui/counter";
import { Marquee } from "@/components/ui/marquee";
import { Reveal } from "@/components/ui/reveal";

export function Stats({ lang, dict }: { lang: Locale; dict: Dictionary["stats"] }) {
  return (
    <section aria-label={dict.coverage} className="relative py-14 sm:py-20">
      <div className="container-x">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.07] lg:grid-cols-4">
          {dict.items.map((item, i) => (
            <Reveal key={item.label} delay={i * 0.06} className="bg-night-950 p-6 sm:p-8">
              <p className="display text-3xl font-semibold text-white sm:text-5xl">
                <Counter value={item.value} decimals={item.decimals} suffix={item.suffix} locale={lang} />
                {/* Drawn with CSS: a "★" character isn't in the page fonts, and finding a system font for it is slow. */}
                {"star" in item && item.star && <span aria-hidden className="star-icon ms-[0.2em]" />}
              </p>
              <p className="mt-2 text-sm text-white/50">{item.label}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <p className="mt-14 text-center text-sm text-white/55">{dict.coverage}</p>
      <Marquee duration={55} className="mt-5">
        {ZONES.map((z) => (
          <span
            key={z.id}
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm whitespace-nowrap text-white/70"
          >
            <MapPin className="size-3.5 text-brand-400" />
            {z.name[lang]}
          </span>
        ))}
      </Marquee>
    </section>
  );
}
