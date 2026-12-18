import { cn } from "@/lib/cn";

type Props = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
};

/** Anchor styled as a button (the site's CTAs are in-page links or store links). */
export function ButtonLink({ variant = "primary", size = "md", className, children, ...rest }: Props) {
  return (
    <a
      {...rest}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-medium whitespace-nowrap transition duration-300 ease-out-expo active:scale-[0.97]",
        size === "lg" ? "h-13 px-7 text-[15px]" : "h-11 px-5 text-sm",
        variant === "primary"
          ? "bg-[linear-gradient(135deg,#8b5cf6,#6d28d9_45%,#4f46e5)] text-white shadow-[0_10px_40px_-10px_rgba(139,92,246,0.9),inset_0_1px_0_rgba(255,255,255,0.25)] hover:shadow-[0_14px_50px_-8px_rgba(139,92,246,1),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110"
          : "glass text-white/90 hover:border-white/20 hover:bg-white/10 hover:text-white",
        className,
      )}
    >
      {variant === "primary" && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 start-0 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      )}
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </a>
  );
}
