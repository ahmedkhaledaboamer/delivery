"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/*
 * Every page-wide effect in one small client component, so the sections themselves stay server-rendered:
 * - scroll reveal: adds `.is-in` to `[data-reveal]` / `[data-inview]` elements as they enter the viewport;
 * - cursor spotlight: sets `--x` / `--y` on the `.spotlight` card under the pointer (once per frame at most);
 * - SVG animations (`svg[data-smil]`) are paused while they are off screen.
 */
export function PageEffects() {
  const pathname = usePathname();

  // Scroll reveal + SVG pausing. Runs again after a client-side navigation, for the new page's elements.
  useEffect(() => {
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          reveal.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    document.querySelectorAll("[data-reveal]:not(.is-in), [data-inview]:not(.is-in)").forEach((el) => reveal.observe(el));

    const svgs = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const svg = entry.target as SVGSVGElement;
        if (entry.isIntersecting) svg.unpauseAnimations();
        else svg.pauseAnimations();
      }
    });
    document.querySelectorAll("svg[data-smil]").forEach((el) => svgs.observe(el));

    document.documentElement.classList.add("effects-ready");
    return () => {
      reveal.disconnect();
      svgs.disconnect();
    };
  }, [pathname]);

  // Cursor spotlight (mouse / pen only).
  useEffect(() => {
    let frame = 0;
    let last: PointerEvent | null = null;
    const update = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const card = (e.target as Element | null)?.closest?.<HTMLElement>(".spotlight");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--x", `${e.clientX - rect.left}px`);
      card.style.setProperty("--y", `${e.clientY - rect.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(update);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
