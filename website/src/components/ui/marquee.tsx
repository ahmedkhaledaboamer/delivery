import { cn } from "@/lib/cn";

type Props = { children: React.ReactNode; reverse?: boolean; duration?: number; className?: string };

/** Endless horizontal scroller (two copies of the content; pauses on hover). */
export function Marquee({ children, reverse, duration = 40, className }: Props) {
  return (
    <div
      className={cn("marquee flex overflow-hidden", className)}
      style={{ "--marquee-duration": `${duration}s` } as React.CSSProperties}
    >
      {[0, 1].map((copy) => (
        <div
          key={copy}
          aria-hidden={copy === 1 || undefined}
          className={cn("marquee-track flex shrink-0 items-stretch gap-4 pe-4", reverse && "marquee-reverse")}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
