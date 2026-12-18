import Image from "next/image";
import type { Dictionary } from "@/i18n";
import { Reveal } from "@/components/ui/reveal";
import { StoreButtons } from "@/components/ui/store-buttons";

export function DownloadCta({ dict }: { dict: Dictionary["cta"] }) {
  return (
    <section id="download" aria-labelledby="download-title" className="cv-auto relative py-16 [--cv-h:760px] sm:py-24">
      <div className="container-x">
        <Reveal y={40}>
          <div className="ring-gradient relative isolate overflow-hidden rounded-[36px] bg-[radial-gradient(120%_120%_at_0%_0%,#4c1d95_0%,#1e1149_45%,#0a0618_100%)] px-6 py-14 sm:px-14 sm:py-20">
            <div aria-hidden className="glow absolute -end-20 -top-24 -z-10 size-[420px] animate-aurora [--glow-scale:1.5] [--glow:rgb(34_211_238/0.25)]" />
            <div aria-hidden className="glow absolute -bottom-32 start-1/4 -z-10 size-[380px] animate-aurora [--glow-scale:1.55] [--glow:rgb(232_121_249/0.2)] [animation-delay:-8s]" />
            <div aria-hidden className="grid-bg absolute inset-0 -z-10 opacity-60" />

            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="text-center lg:text-start">
                <h2 id="download-title" className="display text-4xl/[1.08] font-semibold text-white sm:text-5xl/[1.05] lg:text-6xl/[1.02]">
                  {dict.title}
                </h2>
                <p className="mx-auto mt-5 max-w-lg text-base/7 text-white/70 sm:text-lg/8 lg:mx-0">{dict.subtitle}</p>
                <StoreButtons dict={dict} className="mt-9 justify-center lg:justify-start" />
              </div>
              <div className="relative mx-auto w-full max-w-md">
                <div aria-hidden className="glow absolute inset-[15%] [--glow-scale:1.5] [--glow:rgb(139_92_246/0.4)]" />
                <Image
                  src="/images/store-confirmed.png"
                  alt=""
                  width={720}
                  height={788}
                  sizes="(min-width: 1024px) 420px, 80vw"
                  className="relative h-auto w-full animate-float drop-shadow-[0_30px_50px_rgba(0,0,0,0.55)]"
                />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
