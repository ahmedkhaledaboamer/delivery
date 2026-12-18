type Props = {
  children: React.ReactNode;
  className?: string;
  /** Seconds. */
  delay?: number;
  /** Starting vertical offset in px. */
  y?: number;
  as?: "div" | "span" | "li";
};

/**
 * Fades and lifts its content the first time it scrolls into view.
 * Pure markup + CSS (`[data-reveal]` in globals.css); one shared observer in PageEffects starts it, so a page
 * full of reveals costs no extra JavaScript.
 */
export function Reveal({ children, className, delay = 0, y = 24, as: Tag = "div" }: Props) {
  return (
    <Tag
      data-reveal=""
      className={className}
      style={{ "--reveal-delay": `${delay}s`, "--reveal-y": `${y}px` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
