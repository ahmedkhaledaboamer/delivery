"use client";

import {
  ArrowLeftRight,
  ArrowRight,
  Bike,
  CarFront,
  Check,
  Clock,
  Gauge,
  LoaderCircle,
  MapPin,
  Navigation,
  PackageCheck,
  Play,
  RotateCcw,
  Route,
  Search,
  Star,
  Zap,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { fill, makeFormat } from "@/lib/format";
import { quoteRoute, type Speed, type Vehicle } from "@/lib/pricing";
import { ZONES, zoneById } from "@/lib/zones";
import { tween, useValue, useValueEvent, type Tween } from "@/lib/tween";
import { useNearViewport } from "@/lib/use-near-viewport";
import type { Phase } from "@/components/map/types";

const RouteMap = dynamic(() => import("@/components/map/route-map").then((m) => m.RouteMap), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-night-900">
      <LoaderCircle className="size-6 animate-spin text-brand-300" />
    </div>
  ),
});

const STEPS = ["searching", "assigned", "pickedUp", "delivered"] as const;
const STEP_ICONS = { searching: Search, assigned: Navigation, pickedUp: Route, delivered: PackageCheck };

type Props = { lang: Locale; dict: Dictionary["quote"] };

/** Money that tweens between values instead of jumping. */
function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const mv = useValue(value);
  const [initial] = useState(() => format(value));

  useEffect(() => {
    const controls = tween(mv, value, { duration: 0.7, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [mv, value]);
  useValueEvent(mv, (v) => {
    if (ref.current) ref.current.textContent = format(Math.round(v));
  });

  return (
    <span ref={ref} className="tabular-nums">
      {initial}
    </span>
  );
}

function Choice({
  name,
  checked,
  onChange,
  icon,
  title,
  hint,
  disabled,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon: React.ReactNode;
  title: string;
  hint: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition duration-300",
        checked ? "border-brand-400/70 bg-brand-500/15 shadow-[0_0_0_4px_rgba(139,92,246,0.12)]" : "border-white/10 bg-white/[0.03] hover:border-white/20",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-aqua",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className="sr-only" />
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl transition",
          checked ? "bg-gradient-to-br from-brand-500 to-brand-700 text-white" : "bg-white/[0.06] text-white/60",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-white">{title}</span>
        <span className="block truncate text-xs text-white/50">{hint}</span>
      </span>
    </label>
  );
}

function PlaceSelect({
  label,
  value,
  onChange,
  lang,
  dot,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  lang: Locale;
  dot: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="flex items-center gap-2 text-xs font-medium text-white/50">
        <span className={cn("size-2 rounded-full", dot)} />
        {label}
      </span>
      <span className="relative mt-1.5 block">
        <MapPin className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-white/40" />
        <select
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-white/10 bg-night-800/80 ps-10 pe-9 text-[15px] text-white transition outline-none hover:border-white/20 focus-visible:border-brand-400 focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {ZONES.map((z) => (
            <option key={z.id} value={z.id} className="bg-night-800">
              {z.name[lang]}
            </option>
          ))}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 fill-white/40"
        >
          <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
        </svg>
      </span>
    </label>
  );
}

export function QuoteStudio({ lang, dict }: Props) {
  const f = useMemo(() => makeFormat(lang), [lang]);
  const [pickupId, setPickupId] = useState("marina");
  const [dropoffId, setDropoffId] = useState("downtown");
  const [vehicle, setVehicle] = useState<Vehicle>("motorcycle");
  const [speed, setSpeed] = useState<Speed>("standard");
  const [target, setTarget] = useState<"pickup" | "dropoff">("dropoff");
  const [phase, setPhase] = useState<Phase>("idle");
  const [rating, setRating] = useState(0);
  const [minLeft, setMinLeft] = useState(0);

  const approach = useValue(0);
  const progress = useValue(0);
  // Leaflet (~150 KB) and the map tiles load only when the visitor scrolls near the studio.
  const mapBox = useRef<HTMLDivElement>(null);
  const mapNear = useNearViewport(mapBox);
  const runId = useRef(0);
  const running = useRef<{ controls: Tween[]; timers: number[] }>({ controls: [], timers: [] });

  const pickup = zoneById(pickupId);
  const dropoff = zoneById(dropoffId);
  const quote = useMemo(() => quoteRoute(pickup, dropoff, vehicle, speed), [pickup, dropoff, vehicle, speed]);
  const busy = phase !== "idle" && phase !== "delivered";

  useValueEvent(progress, (v) => setMinLeft(Math.max(0, Math.ceil(quote.etaMinutes[1] * (1 - v)))));

  const stopSimulation = () => {
    runId.current++;
    running.current.controls.forEach((c) => c.stop());
    running.current.timers.forEach((t) => window.clearTimeout(t));
    running.current = { controls: [], timers: [] };
  };

  // Stop timers and tweens if the section unmounts mid-run.
  useEffect(() => {
    const run = running;
    const id = runId;
    return () => {
      id.current++;
      run.current.controls.forEach((c) => c.stop());
      run.current.timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const resetSimulation = () => {
    stopSimulation();
    approach.set(0);
    progress.set(0);
    setPhase("idle");
  };

  const simulate = async () => {
    resetSimulation();
    const id = runId.current;
    const alive = () => runId.current === id;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => running.current.timers.push(window.setTimeout(resolve, ms)));
    const run = (mv: typeof progress, duration: number) => {
      const controls = tween(mv, 1, { duration, ease: [0.45, 0.05, 0.35, 1] });
      running.current.controls.push(controls);
      return controls;
    };

    setRating(0);
    setMinLeft(quote.etaMinutes[1]);
    setPhase("searching");
    await wait(1700);
    if (!alive()) return;
    setPhase("assigned");
    await run(approach, 2.2);
    if (!alive()) return;
    setPhase("pickedUp");
    await run(progress, Math.min(9, Math.max(4.5, 3.5 + quote.distanceKm * 0.25)));
    if (!alive()) return;
    setPhase("delivered");
  };

  const choosePlace = (which: "pickup" | "dropoff", id: string) => {
    resetSimulation();
    const other = which === "pickup" ? dropoffId : pickupId;
    if (id === other) {
      // Picking the other end's place swaps the two.
      setPickupId(dropoffId);
      setDropoffId(pickupId);
      return;
    }
    if (which === "pickup") setPickupId(id);
    else setDropoffId(id);
  };

  const swap = () => {
    resetSimulation();
    setPickupId(dropoffId);
    setDropoffId(pickupId);
  };

  const stepIndex = STEPS.indexOf(phase as (typeof STEPS)[number]);
  const labels = useMemo(
    () => ({ pickup: pickup.name[lang], dropoff: dropoff.name[lang], map: dict.mapLabel }),
    [pickup, dropoff, lang, dict.mapLabel],
  );

  return (
    <div className="ring-gradient overflow-hidden rounded-[32px] bg-night-900/80 shadow-[0_40px_120px_-30px_rgba(124,58,237,0.45)]">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Map */}
        <div ref={mapBox} className="relative min-h-[420px] bg-night-900 sm:min-h-[520px] lg:min-h-[680px]">
          {mapNear && (
            <RouteMap
              lang={lang}
              zones={ZONES}
              pickup={pickup}
              dropoff={dropoff}
              vehicle={vehicle}
              phase={phase}
              approach={approach}
              progress={progress}
              onZoneClick={(id) => choosePlace(target, id)}
              labels={labels}
            />
          )}

          {/* Status chip */}
          <div className="pointer-events-none absolute start-4 top-4 z-10 max-w-[calc(100%-6rem)]">
            {/* Remounts on each phase, so the CSS entrance plays again. */}
            <div
              key={phase === "idle" ? "route" : phase}
              className="glass enter-drop inline-flex items-center gap-2 rounded-full bg-night-900/80 px-3.5 py-2 text-[13px] text-white shadow-lg"
            >
              {phase === "idle" ? (
                <>
                  <span className="truncate">{pickup.name[lang]}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-aqua rtl:rotate-180" />
                  <span className="truncate">{dropoff.name[lang]}</span>
                </>
              ) : (
                <>
                  <span className="relative flex size-2.5">
                    <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/70" />
                    <span className="relative size-2.5 rounded-full bg-rose-400" />
                  </span>
                  <span className="font-semibold tracking-wide text-rose-300 uppercase">{dict.live}</span>
                  <span className="text-white/40">·</span>
                  <span className="truncate">{dict.steps[phase]}</span>
                  {phase === "pickedUp" && (
                    <span className="ms-1 rounded-full bg-aqua/15 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-aqua tabular-nums">
                      {fill(dict.minLeft, { n: minLeft })}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Delivered card */}
          {phase === "delivered" && (
            <div
              className="glass enter-pop absolute inset-x-4 bottom-4 z-10 mx-auto max-w-sm rounded-3xl bg-night-900/90 p-5 text-center shadow-2xl sm:bottom-6"
              role="status"
            >
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-aqua text-night-900 shadow-[0_0_30px_rgba(52,211,153,0.6)]">
                <Check className="size-6" strokeWidth={3} />
              </span>
              <p className="mt-3 text-lg font-semibold text-white">{dict.deliveredTitle}</p>
              <p className="mt-1 text-sm text-white/60">{rating ? dict.thanks : dict.deliveredBody}</p>
              <div className="mt-3 flex justify-center gap-1" dir="ltr">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={fill(dict.rateRider, { n })}
                    aria-pressed={rating >= n}
                    className="rounded-md p-1 transition hover:scale-125"
                  >
                    <Star className={cn("size-6", rating >= n ? "fill-amber-300 text-amber-300" : "text-white/30")} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-6 border-t border-white/[0.07] p-5 sm:p-7 lg:border-t-0 lg:border-s">
          <div className="relative grid gap-3">
            <PlaceSelect
              label={dict.pickup}
              value={pickupId}
              onChange={(id) => choosePlace("pickup", id)}
              lang={lang}
              dot="bg-brand-400 shadow-[0_0_8px_var(--color-brand-400)]"
            />
            <PlaceSelect
              label={dict.dropoff}
              value={dropoffId}
              onChange={(id) => choosePlace("dropoff", id)}
              lang={lang}
              dot="bg-aqua shadow-[0_0_8px_var(--color-aqua)]"
            />
            <button
              type="button"
              onClick={swap}
              aria-label={dict.swap}
              title={dict.swap}
              className="absolute end-3 top-1/2 z-10 flex size-9 -translate-y-1/2 rotate-90 items-center justify-center rounded-full border border-white/15 bg-night-700 text-white/80 shadow-lg transition hover:border-brand-300 hover:text-white"
            >
              <ArrowLeftRight className="size-4" />
            </button>
          </div>

          <fieldset className="flex flex-wrap items-center gap-2 text-xs text-white/50">
            <legend className="sr-only">{dict.tapToSet}</legend>
            <span aria-hidden>{dict.tapToSet}:</span>
            {(["pickup", "dropoff"] as const).map((t) => (
              <label
                key={t}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-aqua",
                  target === t ? "border-white/30 bg-white/10 text-white" : "border-white/10 hover:text-white/80",
                )}
              >
                <input type="radio" name="map-target" className="sr-only" checked={target === t} onChange={() => setTarget(t)} />
                {t === "pickup" ? dict.pickup : dict.dropoff}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-white/50">{dict.vehicle}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Choice
                name="vehicle"
                checked={vehicle === "motorcycle"}
                onChange={() => {
                  resetSimulation();
                  setVehicle("motorcycle");
                }}
                icon={<Bike className="size-4.5" />}
                title={dict.motorcycle}
                hint={dict.motorcycleHint}
              />
              <Choice
                name="vehicle"
                checked={vehicle === "car"}
                onChange={() => {
                  resetSimulation();
                  setVehicle("car");
                }}
                icon={<CarFront className="size-4.5" />}
                title={dict.car}
                hint={dict.carHint}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-medium text-white/50">{dict.speed}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Choice
                name="speed"
                checked={speed === "standard"}
                onChange={() => {
                  resetSimulation();
                  setSpeed("standard");
                }}
                icon={<Gauge className="size-4.5" />}
                title={dict.standard}
                hint={dict.standardHint}
              />
              <Choice
                name="speed"
                checked={speed === "express"}
                onChange={() => {
                  resetSimulation();
                  setSpeed("express");
                }}
                icon={<Zap className="size-4.5" />}
                title={dict.express}
                hint={dict.expressHint}
              />
            </div>
          </fieldset>

          {/* Price */}
          <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-white/50">{dict.total}</p>
                <p className="display mt-1 text-4xl font-semibold text-white" aria-live="polite">
                  <AnimatedNumber value={quote.total} format={(n) => f.money(n)} />
                </p>
              </div>
              <div className="grid gap-1.5 text-end text-xs text-white/60">
                <span className="inline-flex items-center justify-end gap-1.5">
                  <Route className="size-3.5 text-brand-300" />
                  {fill(dict.km, { n: f.number(quote.distanceKm, 1) })}
                </span>
                <span className="inline-flex items-center justify-end gap-1.5">
                  <Clock className="size-3.5 text-aqua" />
                  {fill(dict.minRange, { a: quote.etaMinutes[0], b: quote.etaMinutes[1] })}
                </span>
              </div>
            </div>
            <dl className="mt-4 grid gap-2 border-t border-white/[0.07] pt-4 text-sm">
              <div className="flex justify-between gap-3 text-white/60">
                <dt>{dict.baseFare}</dt>
                <dd className="tabular-nums">{f.money(quote.base, 2)}</dd>
              </div>
              <div className="flex justify-between gap-3 text-white/60">
                <dt>
                  {fill(dict.distanceCharge, {
                    km: fill(dict.km, { n: f.number(quote.distanceKm, 1) }),
                    rate: f.money(quote.perKm),
                  })}
                </dt>
                <dd className="tabular-nums">{f.money(quote.distanceCharge, 2)}</dd>
              </div>
              {speed === "express" && (
                <div className="enter-row flex justify-between gap-3 overflow-hidden text-magenta">
                  <dt>{dict.expressCharge}</dt>
                  <dd className="tabular-nums">{f.money(quote.expressCharge, 2)}</dd>
                </div>
              )}
            </dl>
            <p className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-white/35">
              <span>{dict.rounded}</span>
              <span className="tabular-nums">{fill(dict.vatIncluded, { amount: f.money(quote.vat, 2) })}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={simulate}
            disabled={busy}
            className="group relative inline-flex h-13 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#8b5cf6,#6d28d9_45%,#0891b2)] text-[15px] font-medium text-white shadow-[0_10px_40px_-10px_rgba(139,92,246,0.9)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-progress disabled:brightness-90"
          >
            {busy ? (
              <>
                <LoaderCircle className="size-4.5 animate-spin" />
                {dict.running}
              </>
            ) : phase === "delivered" ? (
              <>
                <RotateCcw className="size-4.5" />
                {dict.again}
              </>
            ) : (
              <>
                <Play className="size-4.5 fill-current rtl:rotate-180" />
                {dict.simulate}
              </>
            )}
          </button>

          {/* Timeline */}
          <ol className="grid grid-cols-4 gap-2" aria-label={dict.live}>
            {STEPS.map((step, i) => {
              const Icon = STEP_ICONS[step];
              const done = stepIndex > i || phase === "delivered";
              const current = stepIndex === i && phase !== "delivered";
              return (
                <li key={step} className="text-center" aria-current={current ? "step" : undefined}>
                  <div className="relative h-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-brand-400 to-aqua transition-transform ease-out-expo rtl:origin-right"
                      style={{
                        transform: `scaleX(${done ? 1 : current ? 0.55 : 0})`,
                        transitionDuration: current ? "1.6s" : "0.5s",
                      }}
                    />
                  </div>
                  <Icon
                    className={cn(
                      "mx-auto mt-2.5 size-4 transition-colors",
                      done ? "text-aqua" : current ? "animate-blink text-white" : "text-white/25",
                    )}
                  />
                  <p className={cn("mt-1 text-[11px] leading-tight", done || current ? "text-white/80" : "text-white/35")}>
                    {dict.steps[step]}
                  </p>
                </li>
              );
            })}
          </ol>

          <p className="text-[11px]/5 text-white/35">{dict.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}
