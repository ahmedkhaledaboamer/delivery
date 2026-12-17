import { cn } from "@/lib/cn";

/**
 * A card with a soft glow that follows the cursor (styles: `.spotlight` in globals.css). The pointer position
 * comes from one shared listener in PageEffects, so the card itself needs no JavaScript.
 */
export function SpotlightCard({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cn("spotlight", className)}>
      {children}
    </div>
  );
}
