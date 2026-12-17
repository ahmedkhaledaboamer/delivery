import { Quote } from "lucide-react";
import type { Dictionary } from "@/i18n";
import { Marquee } from "@/components/ui/marquee";
import { SectionHeading } from "@/components/ui/section-heading";

type Review = Dictionary["reviews"]["items"][number];

const AVATAR = [
  "from-brand-400 to-brand-700",
  "from-aqua to-sky-600",
  "from-magenta to-brand-600",
  "from-amber-300 to-rose-500",
  "from-emerald-300 to-teal-600",
  "from-indigo-300 to-indigo-600",
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .replace(/\./g, "")
    .slice(0, 2);
}

function ReviewCard({ review, index }: { review: Review; index: number }) {
  return (
    <figure className="glass relative flex w-[320px] shrink-0 flex-col justify-between rounded-3xl p-6 sm:w-[380px]">
      <Quote aria-hidden className="absolute end-5 top-5 size-8 text-white/[0.06]" />
      <div>
        {/* Five stars as one masked element (the cards repeat in the marquees, so this saves 100+ SVGs). */}
        <span aria-hidden className="stars-5 block text-amber-300" />
        <blockquote className="mt-4 text-[15px]/7 text-white/80">{review.quote}</blockquote>
      </div>
      <figcaption className="mt-6 flex items-center gap-3">
        <span
          className={`flex size-10 items-center justify-center rounded-full bg-gradient-to-br text-sm font-semibold text-white ${AVATAR[index % AVATAR.length]}`}
        >
          {initials(review.name)}
        </span>
        <span>
          <span className="block text-sm font-semibold text-white">{review.name}</span>
          <span className="block text-xs text-white/50">{review.meta}</span>
        </span>
      </figcaption>
    </figure>
  );
}

export function Testimonials({ dict }: { dict: Dictionary["reviews"] }) {
  const first = dict.items.slice(0, 3);
  const second = dict.items.slice(3);
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="cv-auto relative overflow-hidden py-24 [--cv-h:900px] sm:py-32">
      <div className="container-x">
        <SectionHeading id="reviews-title" eyebrow={dict.eyebrow} title={dict.title} />
      </div>
      <div className="mt-14 grid gap-4">
        <Marquee duration={50}>
          {[...first, ...first].map((r, i) => (
            <ReviewCard key={`${r.name}-${i}`} review={r} index={i % 3} />
          ))}
        </Marquee>
        <Marquee duration={58} reverse>
          {[...second, ...second].map((r, i) => (
            <ReviewCard key={`${r.name}-${i}`} review={r} index={(i % 3) + 3} />
          ))}
        </Marquee>
      </div>
    </section>
  );
}
