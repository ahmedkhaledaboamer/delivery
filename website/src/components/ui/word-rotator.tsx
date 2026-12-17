"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Cycles through words in place. Every word sits in the same grid cell (invisible copies keep
 * the width of the longest one), so the heading never jumps. The words move with CSS transitions
 * (`.rotator-word` in globals.css); this component only changes which one is active.
 */
export function WordRotator({ words, className, interval = 2600 }: { words: string[]; className?: string; interval?: number }) {
  const [{ index, previous }, setState] = useState({ index: 0, previous: -1 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      // Hidden tab: don't advance (and don't render) until the visitor is back.
      if (document.hidden) return;
      setState((s) => ({ index: (s.index + 1) % words.length, previous: s.index }));
    }, interval);
    return () => window.clearInterval(id);
  }, [words.length, interval]);

  return (
    <span className={cn("relative inline-grid", className)}>
      {/* Screen readers get the first phrase only, not a changing heading. */}
      <span className="sr-only">{words[0]}</span>
      {words.map((w) => (
        <span key={`size-${w}`} aria-hidden className="invisible [grid-area:1/1]">
          {w}
        </span>
      ))}
      {words.map((w, i) => (
        <span
          key={w}
          aria-hidden
          className={cn("rotator-word text-gradient [grid-area:1/1]", i === index && "is-on", i === previous && "is-out")}
        >
          {w}
        </span>
      ))}
    </span>
  );
}
