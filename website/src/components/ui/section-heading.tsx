import { cn } from "@/lib/cn";
import { Reveal } from "./reveal";

type Props = {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  align?: "center" | "start";
  className?: string;
  id?: string;
};

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-brand-200",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-gradient-to-r from-brand-400 to-aqua shadow-[0_0_10px_var(--color-aqua)]" />
      {children}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, align = "center", className, id }: Props) {
  return (
    <div className={cn("max-w-3xl", align === "center" ? "mx-auto text-center" : "text-start", className)}>
      <Reveal>
        <Eyebrow>{eyebrow}</Eyebrow>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 id={id} className="display mt-5 text-4xl/[1.08] font-semibold text-white sm:text-5xl/[1.05]">
          {title}
        </h2>
      </Reveal>
      {subtitle && (
        <Reveal delay={0.1}>
          <p className="mt-5 text-base/7 text-white/60 sm:text-lg/8">{subtitle}</p>
        </Reveal>
      )}
    </div>
  );
}
