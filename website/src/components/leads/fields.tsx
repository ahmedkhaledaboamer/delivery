"use client";

import { cn } from "@/lib/cn";

/** Shared look of text inputs, selects and textareas in the lead forms. */
export const controlClass =
  "w-full rounded-xl border border-white/10 bg-night-800/80 px-4 text-[15px] text-white placeholder:text-white/30 outline-none transition hover:border-white/20 focus-visible:border-brand-400 focus-visible:ring-4 focus-visible:ring-brand-500/20 aria-[invalid=true]:border-rose-400/70 aria-[invalid=true]:focus-visible:ring-rose-500/20";

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: (a11y: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
};

/** Label + control + error message, wired together for screen readers. */
export function Field({ id, label, error, hint, className, children }: FieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm font-medium text-white/80">
        {label}
        {hint && <span className="text-xs font-normal text-white/55">{hint}</span>}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error ? errorId : undefined })}
      {error && (
        <p id={errorId} className="text-xs text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

type Option = { value: string; label: string; icon?: React.ReactNode };

/** A row of radio "pills" (Yes / No, Motorcycle / Car) inside a fieldset. */
export function ChoiceGroup({
  name,
  legend,
  options,
  error,
  id,
}: {
  name: string;
  legend: string;
  options: Option[];
  error?: string;
  id: string;
}) {
  const errorId = `${id}-error`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="grid content-start gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-white/80">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o, i) => (
          <label
            key={o.value}
            className={cn(
              "flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm text-white/75 transition",
              "border-white/10 bg-white/[0.03] hover:border-white/20",
              "has-[:checked]:border-brand-400/70 has-[:checked]:bg-brand-500/15 has-[:checked]:text-white",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-aqua",
              error && "border-rose-400/50",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              id={i === 0 ? id : undefined}
              // Lets the form move focus here when this group has an error.
              data-invalid={error && i === 0 ? "" : undefined}
              className="sr-only"
            />
            {o.icon}
            {o.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="text-xs text-rose-300">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** Native select with the site's chevron. */
export function Select({
  options,
  placeholder,
  ...rest
}: React.ComponentProps<"select"> & { options: Option[]; placeholder: string }) {
  return (
    <span className="relative block">
      <select {...rest} defaultValue="" className={cn(controlClass, "h-12 cursor-pointer appearance-none pe-10")}>
        <option value="" disabled className="bg-night-800">
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-night-800">
            {o.label}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 fill-white/40">
        <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
      </svg>
    </span>
  );
}
