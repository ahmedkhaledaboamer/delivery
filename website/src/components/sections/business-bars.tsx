// Sample orders-per-hour shape for the dashboard mockup (morning and evening peaks).
const BARS = [22, 30, 46, 64, 58, 40, 36, 52, 74, 92, 80, 60];

/** Bars grow from the bottom when the mockup scrolls into view (CSS: `.grow-bar`, started by PageEffects). */
export function BusinessBars() {
  return (
    <div data-inview="" className="flex h-28 items-end gap-1.5" aria-hidden>
      {BARS.map((h, i) => (
        <span
          key={i}
          className="grow-bar flex-1 origin-bottom rounded-t-md bg-gradient-to-t from-brand-600/60 to-brand-300"
          style={{ height: `${h}%`, "--i": i } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
