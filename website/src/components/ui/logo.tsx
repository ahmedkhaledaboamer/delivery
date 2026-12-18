import Image from "next/image";
import { cn } from "@/lib/cn";

/** Logo mark + "APEX AORA" wordmark. Always left-to-right, in both languages. */
export function Logo({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  const lg = size === "lg";
  return (
    <span dir="ltr" className={cn("inline-flex items-center gap-2.5", className)}>
      <Image
        src="/images/logo-mark.png"
        alt=""
        width={376}
        height={191}
        // Shown 32/44px tall: without sizes the browser would fetch the full 376px file.
        sizes={lg ? "87px" : "63px"}
        className={cn("w-auto drop-shadow-[0_0_12px_rgba(139,92,246,0.6)]", lg ? "h-11" : "h-8")}
      />
      <Image
        src="/images/logo-wordmark-light.png"
        alt="APEX AORA"
        width={531}
        height={54}
        sizes={lg ? "157px" : "118px"}
        className={cn("w-auto", lg ? "h-4" : "h-3")}
      />
    </span>
  );
}
