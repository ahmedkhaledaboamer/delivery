import { ArrowUpRight, CalendarClock, Zap } from "lucide-react";
import Image from "next/image";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { fill, makeFormat } from "@/lib/format";
import { PERSONAL_SHOPPING_FEE } from "@/lib/pricing";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { SpotlightCard } from "@/components/ui/spotlight-card";

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs whitespace-nowrap text-white/70">{children}</span>
  );
}

function BigCard({
  title,
  body,
  image,
  imageAlt = "",
  tags,
  glow,
  className,
  cta,
  compact,
}: {
  title: string;
  body: string;
  image: string;
  imageAlt?: string;
  tags: string[];
  glow: string;
  className?: string;
  cta: string;
  /** Narrow bento cell: smaller illustration so the tag keeps its line. */
  compact?: boolean;
}) {
  return (
    <SpotlightCard
      className={cn(
        "group glass flex h-full flex-col justify-between rounded-[28px] p-7 transition duration-500 ease-out-expo hover:-translate-y-1 hover:border-white/20 sm:p-8",
        className,
      )}
    >
      <div aria-hidden className={cn("glow absolute -end-16 -top-16 size-64 transition-[scale] duration-700 [--glow-scale:1.6] group-hover:[--glow-scale:2]", glow)} />
      <div className="relative flex items-start justify-between gap-4">
        <div className="max-w-[17rem]">
          <h3 className="text-2xl font-semibold text-white">{title}</h3>
          <p className="mt-3 text-[15px]/7 text-white/60">{body}</p>
        </div>
        <a
          href="#quote"
          aria-label={`${cta} — ${title}`}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/70 transition group-hover:border-white/30 group-hover:bg-white group-hover:text-night-900"
        >
          <ArrowUpRight className="size-4.5 rtl:-scale-x-100" />
        </a>
      </div>
      <div className="relative mt-6 flex items-end justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
        </div>
        <Image
          src={image}
          alt={imageAlt}
          width={720}
          height={480}
          sizes={compact ? "(min-width: 640px) 160px, 144px" : "(min-width: 640px) 208px, 160px"}
          className={cn(
            "-mb-3 -me-3 h-auto shrink-0 drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)] transition duration-700 ease-out-expo group-hover:-translate-y-2 group-hover:scale-105",
            compact ? "w-36 sm:w-40" : "w-40 sm:w-52",
          )}
        />
      </div>
    </SpotlightCard>
  );
}

function SmallCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <SpotlightCard className="group glass flex h-full items-start gap-4 rounded-[24px] p-6 transition duration-500 ease-out-expo hover:-translate-y-1 hover:border-white/20">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/30 to-aqua/20 text-white ring-1 ring-white/10">
        {icon}
      </span>
      <div>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="mt-1.5 text-sm/6 text-white/55">{body}</p>
      </div>
    </SpotlightCard>
  );
}

export function Services({ lang, dict }: { lang: Locale; dict: Dictionary["services"] }) {
  const f = makeFormat(lang);
  return (
    <section id="services" aria-labelledby="services-title" className="cv-auto relative py-24 [--cv-h:1900px] sm:py-32 lg:[--cv-h:1200px]">
      <div className="container-x">
        <SectionHeading id="services-title" eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.subtitle} />

        <div className="mt-16 grid gap-4 lg:grid-cols-6">
          <Reveal className="lg:col-span-3">
            <BigCard {...dict.send} image="/images/box.png" glow="[--glow:rgb(124_58_237/0.4)]" cta={dict.cta} />
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-3">
            <BigCard {...dict.receive} image="/images/hands-box.png" glow="[--glow:rgb(34_211_238/0.25)]" cta={dict.cta} />
          </Reveal>
          <Reveal delay={0.04} className="lg:col-span-2">
            <BigCard
              title={dict.shopping.title}
              body={dict.shopping.body}
              tags={[fill(dict.shopping.tag, { fee: f.money(PERSONAL_SHOPPING_FEE) })]}
              image="/images/shopping-bag.png"
              glow="[--glow:rgb(232_121_249/0.25)]"
              cta={dict.cta}
              compact
            />
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-2">
            <BigCard
              title={dict.store.title}
              body={dict.store.body}
              tags={[dict.store.tag]}
              image="/images/store.png"
              glow="[--glow:rgb(99_102_241/0.3)]"
              cta={dict.cta}
              compact
            />
          </Reveal>
          <div className="grid gap-4 lg:col-span-2">
            <Reveal delay={0.16}>
              <SmallCard icon={<Zap className="size-5" />} title={dict.express.title} body={dict.express.body} />
            </Reveal>
            <Reveal delay={0.22}>
              <SmallCard icon={<CalendarClock className="size-5" />} title={dict.scheduled.title} body={dict.scheduled.body} />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
