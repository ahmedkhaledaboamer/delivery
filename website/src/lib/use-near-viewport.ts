import { useEffect, useState, type RefObject } from "react";

/**
 * Becomes true (and stays true) once the element is within `margin` of the viewport.
 * Used to start loading heavy, below-the-fold parts (the Leaflet map) only when the visitor gets close.
 */
export function useNearViewport(ref: RefObject<Element | null>, margin = "600px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: `${margin} 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, margin, near]);
  return near;
}
