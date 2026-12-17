import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/*
 * A few lines of animation plumbing instead of a whole animation library:
 * - `Value`: a number that notifies listeners when it changes (no React re-render).
 * - `tween()`: animates a Value with requestAnimationFrame and a cubic-bezier easing.
 * Used by the quote studio and the tracking page to move the rider marker smoothly.
 */

type Listener = (v: number) => void;

export class Value {
  private current: number;
  private listeners = new Set<Listener>();
  constructor(initial: number) {
    this.current = initial;
  }
  get() {
    return this.current;
  }
  set(v: number) {
    if (v === this.current) return;
    this.current = v;
    this.listeners.forEach((l) => l(v));
  }
  /** Subscribe to changes; returns the unsubscribe function. */
  on(_event: "change", listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

/** A Value that lives as long as the component. */
export function useValue(initial: number) {
  const [value] = useState(() => new Value(initial));
  return value;
}

/** Runs `listener` on every change of `value` (always the latest listener, no re-subscribe). */
export function useValueEvent(value: Value, listener: Listener) {
  const ref = useRef(listener);
  useEffect(() => {
    ref.current = listener;
  });
  useEffect(() => value.on("change", (v) => ref.current(v)), [value]);
}

export type Easing = readonly [number, number, number, number] | "linear";

/** CSS-style cubic-bezier(x1, y1, x2, y2) as a function of progress 0..1. */
export function cubicBezier([x1, y1, x2, y2]: readonly [number, number, number, number]) {
  const a = (p1: number, p2: number) => 1 - 3 * p2 + 3 * p1;
  const b = (p1: number, p2: number) => 3 * p2 - 6 * p1;
  const c = (p1: number) => 3 * p1;
  const at = (t: number, p1: number, p2: number) => ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t;
  const slope = (t: number, p1: number, p2: number) => 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1);
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Newton–Raphson, then bisection if the slope is too flat.
    let t = x;
    for (let i = 0; i < 6; i++) {
      const s = slope(t, x1, x2);
      if (Math.abs(s) < 1e-6) break;
      t -= (at(t, x1, x2) - x) / s;
    }
    if (t < 0 || t > 1 || Math.abs(at(t, x1, x2) - x) > 1e-4) {
      let lo = 0;
      let hi = 1;
      t = x;
      for (let i = 0; i < 30; i++) {
        const v = at(t, x1, x2);
        if (Math.abs(v - x) < 1e-5) break;
        if (v < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return at(t, y1, y2);
  };
}

export type Tween = PromiseLike<void> & { stop: () => void };

/** Animates `value` to `to` over `duration` seconds. Resolves when done (also when stopped). */
export function tween(value: Value, to: number, { duration, ease = "linear" }: { duration: number; ease?: Easing }): Tween {
  const from = value.get();
  const curve = ease === "linear" ? (x: number) => x : cubicBezier(ease);
  let frame = 0;
  let resolve!: () => void;
  const done = new Promise<void>((r) => (resolve = r));
  if (duration <= 0 || typeof window === "undefined") {
    value.set(to);
    resolve();
  } else {
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / (duration * 1000));
      value.set(from + (to - from) * curve(p));
      if (p < 1) frame = requestAnimationFrame(step);
      else resolve();
    };
    frame = requestAnimationFrame(step);
  }
  return {
    then: (onFulfilled, onRejected) => done.then(onFulfilled, onRejected),
    stop: () => {
      cancelAnimationFrame(frame);
      resolve();
    },
  };
}

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(reducedQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** True when the visitor asked the system to reduce motion. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
}
