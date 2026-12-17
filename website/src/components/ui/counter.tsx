"use client";

import { useEffect, useMemo, useRef } from "react";
import { intlLocale, type Locale } from "@/i18n/config";
import { cubicBezier } from "@/lib/tween";

type Props = { value: number; locale: Locale; decimals?: number; suffix?: string };

const ease = cubicBezier([0.16, 1, 0.3, 1]);

/** Counts up to `value` when it scrolls into view. The server renders the final number. */
export function Counter({ value, locale, decimals = 0, suffix = "" }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = useMemo(
    () => new Intl.NumberFormat(intlLocale(locale), { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    [locale, decimals],
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / 2000);
          el.textContent = fmt.format(value * ease(p)) + suffix;
          if (p < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    // Start from zero only if the number isn't on screen yet (no flash of the final value going back to 0).
    const rect = el.getBoundingClientRect();
    if (rect.top > window.innerHeight) el.textContent = fmt.format(0) + suffix;
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, fmt, suffix]);

  return (
    <span ref={ref} className="tabular-nums">
      {fmt.format(value)}
      {suffix}
    </span>
  );
}
