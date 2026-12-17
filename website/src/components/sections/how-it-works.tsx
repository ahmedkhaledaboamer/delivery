import { CarFront, MapPinned, PackageCheck, Radar } from "lucide-react";
import type { Dictionary } from "@/i18n";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

const ICONS = [MapPinned, CarFront, Radar, PackageCheck];

export function HowItWorks({ dict }: { dict: Dictionary["how"] }) {
  return (
    <section id="how" aria-labelledby="how-title" className="cv-auto relative py-24 [--cv-h:1300px] sm:py-32 lg:[--cv-h:700px]">
      <div aria-hidden className="glow absolute inset-x-0 top-1/3 -z-10 mx-auto h-72 max-w-4xl [--glow-scale:1.7] [--glow:rgb(109_40_217/0.16)]" />
      <div className="container-x">
        <SectionHeading id="how-title" eyebrow={dict.eyebrow} title={dict.title} subtitle={dict.subtitle} />

        <div className="relative mt-20">
          {/* Route line joining the step badges, with a parcel dot travelling along it (desktop). */}
          <div aria-hidden className="pointer-events-none absolute inset-x-[12.5%] top-8 hidden lg:block">
            <div className="border-t border-dashed border-white/15" />
            {/* Full-width track that slides by its own width (a transform), carrying the dot at its start. */}
            <span className="travel-dot absolute inset-x-0 -top-[5px] flex">
              <span className="size-2.5 rounded-full bg-aqua shadow-[0_0_14px_3px_rgba(34,211,238,0.7)]" />
            </span>
          </div>

          <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {dict.steps.map((step, i) => {
              const Icon = ICONS[i];
              return (
                <Reveal as="li" key={step.title} delay={i * 0.1} className="relative text-center">
                  <div className="relative mx-auto flex size-16 items-center justify-center">
                    <span className="absolute inset-0 rounded-2xl bg-gradient-to-br from-brand-500 to-aqua opacity-30 blur-xl" />
                    <span className="ring-gradient relative flex size-16 items-center justify-center rounded-2xl bg-night-800 text-white">
                      <Icon className="size-6" />
                    </span>
                    <span className="absolute -end-2 -top-2 flex size-6 items-center justify-center rounded-full bg-white text-xs font-semibold text-night-900 tabular-nums">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold text-white">{step.title}</h3>
                  <p className="mx-auto mt-2 max-w-[16rem] text-sm/6 text-white/55">{step.body}</p>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
