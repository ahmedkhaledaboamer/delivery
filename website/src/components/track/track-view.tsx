"use client";

import {
  ArrowRight,
  Bike,
  CarFront,
  Check,
  Copy,
  Headset,
  LoaderCircle,
  MapPin,
  Navigation,
  PackageCheck,
  PackageSearch,
  PackageX,
  Route,
  Search,
} from "lucide-react";
import dynamic from "next/dynamic";
import { usePrefersReducedMotion, useValue } from "@/lib/tween";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, use, useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n";
import { intlLocale, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { fill } from "@/lib/format";
import { DEMO_CODES, lookupOrder, normalizeOrderCode, type TrackedOrder } from "@/lib/tracking";
import { zoneById } from "@/lib/zones";
import type { Phase } from "@/components/map/types";
import { ButtonLink } from "@/components/ui/button-link";

const RouteMap = dynamic(() => import("@/components/map/route-map").then((m) => m.RouteMap), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-night-900">
      <LoaderCircle className="size-6 animate-spin text-brand-300" />
    </div>
  ),
});

type Dict = Dictionary["track"];
type Props = { lang: Locale; dict: Dict };

/** One lookup per code per visit (the promise is reused across renders, as `use()` requires). */
const lookups = new Map<string, Promise<TrackedOrder | null>>();
const lookup = (code: string) => {
  let p = lookups.get(code);
  if (!p) {
    p = lookupOrder(code);
    lookups.set(code, p);
  }
  return p;
};

/** false while prerendering / hydrating, true once running in the browser. */
const noopSubscribe = () => () => {};
const useIsClient = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

/** Order-number search box. `initial` is the code from the URL. */
function TrackForm({ lang, dict, initial = "" }: Props & { initial?: string }) {
  const router = useRouter();
  const uid = useId();
  const [error, setError] = useState(false);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = new FormData(e.currentTarget).get("code");
    const code = normalizeOrderCode(typeof raw === "string" ? raw : "");
    setError(!code);
    if (code) router.push(`/${lang}/track?code=${code}`, { scroll: false });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto mt-10 w-full max-w-xl" role="search">
      <label htmlFor={`${uid}-code`} className="sr-only">
        {dict.label}
      </label>
      <div className="ring-gradient flex items-center gap-2 rounded-2xl bg-night-800/80 p-2 shadow-[0_20px_60px_-25px_rgba(124,58,237,0.6)]">
        <PackageSearch aria-hidden className="ms-2 size-5 shrink-0 text-brand-300" />
        <input
          // Remount when the URL's code changes, so the box shows it.
          key={initial}
          id={`${uid}-code`}
          name="code"
          defaultValue={initial}
          placeholder={dict.placeholder}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          dir="ltr"
          aria-invalid={error}
          aria-describedby={error ? `${uid}-error` : `${uid}-hint`}
          className="h-12 min-w-0 flex-1 bg-transparent px-2 font-mono text-[15px] tracking-wide text-white uppercase outline-none placeholder:text-white/30 rtl:text-end"
        />
        <button
          type="submit"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#8b5cf6,#6d28d9_45%,#4f46e5)] px-5 text-sm font-medium text-white transition hover:brightness-110 active:scale-[0.97]"
        >
          <Search className="size-4" />
          {dict.submit}
        </button>
      </div>
      {error ? (
        <p id={`${uid}-error`} role="alert" className="mt-2.5 text-center text-sm text-rose-300">
          {dict.invalid}
        </p>
      ) : (
        <p id={`${uid}-hint`} className="mt-3 text-center text-xs text-white/55">
          {/* Demo only — remove together with dict.demoHint once the page uses the API. */}
          {dict.demoHint.split(/(\{a\}|\{b\})/).map((part, i) =>
            part === "{a}" || part === "{b}" ? (
              <Link
                key={i}
                href={`/${lang}/track?code=${part === "{a}" ? DEMO_CODES[0] : DEMO_CODES[1]}`}
                scroll={false}
                dir="ltr"
                className="font-mono text-white/75 underline underline-offset-2 hover:text-white"
              >
                {part === "{a}" ? DEMO_CODES[0] : DEMO_CODES[1]}
              </Link>
            ) : (
              part
            ),
          )}
        </p>
      )}
    </form>
  );
}

/**
 * Shown while the search params aren't known yet (prerender). Same boxes as TrackView without a code,
 * including the empty result slot, so nothing below moves when it hydrates.
 */
export function TrackFallback(props: Props) {
  return (
    <>
      <TrackForm {...props} />
      <div className="mt-12" />
    </>
  );
}

/** Reads ?code= from the URL. Must be rendered inside <Suspense> (see the page). */
export function TrackView({ lang, dict }: Props) {
  const params = useSearchParams();
  const isClient = useIsClient();
  const raw = params.get("code") ?? "";
  const code = normalizeOrderCode(raw);

  return (
    <>
      <TrackForm lang={lang} dict={dict} initial={code ?? raw} />
      <div aria-live="polite" className="mt-12">
        {code && isClient && (
          <Suspense key={code} fallback={<Loading text={dict.loading} />}>
            <TrackResult lang={lang} dict={dict} promise={lookup(code)} />
          </Suspense>
        )}
      </div>
    </>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <p className="flex items-center justify-center gap-2.5 py-16 text-sm text-white/60">
      <LoaderCircle className="size-5 animate-spin text-brand-300" />
      {text}
    </p>
  );
}

const PHASE: Record<TrackedOrder["status"], Phase> = {
  "finding-rider": "searching",
  "rider-assigned": "assigned",
  "picked-up": "pickedUp",
  delivered: "delivered",
  cancelled: "idle",
};

const STEPS = [
  { key: "confirmed", icon: Check },
  { key: "assigned", icon: Navigation },
  { key: "pickedUp", icon: Route },
  { key: "delivered", icon: PackageCheck },
] as const;

function TrackResult({ lang, dict, promise }: Props & { promise: Promise<TrackedOrder | null> }) {
  const order = use(promise);
  if (!order) return <NotFound lang={lang} dict={dict} />;
  return <OrderView lang={lang} dict={dict} order={order} />;
}

function NotFound({ lang, dict }: Props) {
  return (
    <div className="glass mx-auto max-w-xl rounded-3xl p-8 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white/[0.06] text-rose-300 ring-1 ring-white/10">
        <PackageX className="size-6" />
      </span>
      <h2 className="mt-5 text-xl font-semibold text-white">{dict.notFoundTitle}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm/6 text-white/60">{dict.notFoundBody}</p>
      <Link
        href={`/${lang}#contact`}
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-medium text-white/85 transition hover:border-white/30 hover:text-white"
      >
        <Headset className="size-4" />
        {dict.contactSupport}
      </Link>
    </div>
  );
}

function OrderView({ lang, dict, order }: Props & { order: TrackedOrder }) {
  const reduceMotion = usePrefersReducedMotion();
  const pickup = zoneById(order.pickupZone);
  const dropoff = zoneById(order.dropoffZone);
  const phase = PHASE[order.status];
  const active = order.status !== "delivered" && order.status !== "cancelled";
  const approach = useValue(order.status === "rider-assigned" ? order.progress : 0);
  const progress = useValue(order.status === "picked-up" ? order.progress : 0);
  const [copied, setCopied] = useState(false);

  const time = useMemo(() => new Intl.DateTimeFormat(intlLocale(lang), { hour: "2-digit", minute: "2-digit" }), [lang]);
  const at = (iso: string | null) => (iso ? time.format(new Date(iso)) : null);
  const labels = useMemo(
    () => ({ pickup: pickup.name[lang], dropoff: dropoff.name[lang], map: dict.mapLabel }),
    [pickup, dropoff, lang, dict.mapLabel],
  );

  // Ease the rider a little further along the route, so the map feels alive: 6% of the route over a minute.
  // The steps are a few metres each, so once a second looks smooth and keeps the page idle in between.
  useEffect(() => {
    if (reduceMotion || !active) return;
    const mv = order.status === "rider-assigned" ? approach : order.status === "picked-up" ? progress : null;
    if (!mv) return;
    const end = Math.min(0.95, mv.get() + 0.06);
    const perSecond = (end - mv.get()) / 60;
    const id = window.setInterval(() => {
      const next = Math.min(end, mv.get() + perSecond);
      mv.set(next);
      if (next >= end) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [reduceMotion, active, order.status, approach, progress]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (permissions / insecure context) — nothing else to do.
    }
  };

  const doneIndex = STEPS.findLastIndex((s) => order.timeline[s.key]);
  const VehicleIcon = order.vehicle === "car" ? CarFront : Bike;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      {/* Map */}
      <div className="ring-gradient relative min-h-[360px] overflow-hidden rounded-[28px] bg-night-900 sm:min-h-[460px]">
        <RouteMap
          lang={lang}
          zones={[]}
          pickup={pickup}
          dropoff={dropoff}
          vehicle={order.vehicle}
          phase={phase}
          approach={approach}
          progress={progress}
          labels={labels}
        />
        <div className="pointer-events-none absolute start-4 top-4 z-10">
          <span className="glass inline-flex items-center gap-2 rounded-full bg-night-900/85 px-3.5 py-2 text-[13px] text-white shadow-lg">
            {active ? (
              <>
                <span className="relative flex size-2.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/70" />
                  <span className="relative size-2.5 rounded-full bg-rose-400" />
                </span>
                <span className="font-semibold tracking-wide text-rose-300 uppercase">{dict.live}</span>
                <span className="text-white/40">·</span>
              </>
            ) : (
              <Check className="size-3.5 text-emerald-300" strokeWidth={3} />
            )}
            {dict.status[order.status]}
          </span>
        </div>
      </div>

      {/* Details */}
      <div className="grid content-start gap-4">
        <section className="ring-gradient rounded-[28px] bg-night-800/80 p-6 sm:p-7" aria-labelledby="track-headline">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-white/50">
              {dict.order.split("{code}")[0]}
              <span dir="ltr" className="font-mono text-white/75">
                {order.code}
              </span>
              {dict.order.split("{code}")[1]}
            </p>
            {order.demo && (
              <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 ring-1 ring-amber-300/25">
                {dict.demoBadge}
              </span>
            )}
          </div>
          <h2 id="track-headline" className="display mt-3 text-2xl font-semibold text-white sm:text-3xl">
            {dict.headline[order.status]}
          </h2>

          {active && order.etaMinutes && (
            <div className="mt-5 rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-4">
              <p className="text-xs text-white/50">{dict.arriving}</p>
              <p className="display mt-1 text-3xl font-semibold text-white tabular-nums">
                {fill(dict.minRange, { a: order.etaMinutes[0], b: order.etaMinutes[1] })}
              </p>
            </div>
          )}
          {order.status === "delivered" && order.timeline.delivered && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1.5 text-sm text-emerald-200 ring-1 ring-emerald-400/25">
              <PackageCheck className="size-4" />
              {fill(dict.deliveredAt, { time: at(order.timeline.delivered) ?? "" })}
            </p>
          )}

          <dl className="mt-5 grid gap-3 border-t border-white/[0.07] pt-5 text-sm">
            {order.riderFirstName && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-white/50">{dict.rider}</dt>
                <dd className="flex items-center gap-2.5 text-white">
                  <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-aqua text-xs font-semibold">
                    {order.riderFirstName[0]}
                  </span>
                  <span>
                    {order.riderFirstName}
                    <span className="text-white/45"> · </span>
                    <span className="inline-flex items-center gap-1 text-white/70">
                      <VehicleIcon className="size-3.5" />
                      {dict.vehicle[order.vehicle]}
                    </span>
                  </span>
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-white/50">{dict.from}</dt>
              <dd className="flex items-center gap-1.5 text-white">
                <MapPin className="size-3.5 text-brand-300" />
                {pickup.name[lang]}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-white/50">{dict.to}</dt>
              <dd className="flex items-center gap-1.5 text-white">
                <MapPin className="size-3.5 text-aqua" />
                {dropoff.name[lang]}
              </dd>
            </div>
          </dl>
        </section>

        <section className="glass rounded-[28px] p-6 sm:p-7" aria-labelledby="track-timeline">
          <h3 id="track-timeline" className="text-sm font-medium text-white/70">
            {dict.timeline}
          </h3>
          <ol className="mt-4 grid gap-0">
            {STEPS.map((step, i) => {
              const done = i <= doneIndex;
              const current = active && i === doneIndex + 1;
              const Icon = step.icon;
              return (
                <li key={step.key} className="relative flex gap-3.5 pb-5 last:pb-0" aria-current={current ? "step" : undefined}>
                  {i < STEPS.length - 1 && (
                    <span
                      aria-hidden
                      className={cn("absolute start-[15px] top-8 bottom-0 w-0.5 rounded-full", done && i < doneIndex ? "bg-gradient-to-b from-brand-400 to-aqua" : "bg-white/10")}
                    />
                  )}
                  <span
                    className={cn(
                      "relative flex size-8 shrink-0 items-center justify-center rounded-full ring-1",
                      done ? "bg-gradient-to-br from-brand-500 to-aqua text-white ring-transparent" : current ? "bg-white/10 text-white ring-white/30" : "bg-white/[0.03] text-white/30 ring-white/10",
                    )}
                  >
                    <Icon className={cn("size-4", current && "animate-blink")} />
                  </span>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3 pt-1">
                    <span className={cn("text-sm", done || current ? "text-white" : "text-white/55")}>{dict.steps[step.key]}</span>
                    <span className="text-xs text-white/55 tabular-nums">{at(order.timeline[step.key]) ?? dict.pending}</span>
                  </div>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={copyLink}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-full border border-white/12 px-4 text-sm text-white/80 transition hover:border-white/25 hover:text-white"
          >
            {copied ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
            <span aria-live="polite">{copied ? dict.copied : dict.copy}</span>
          </button>
        </section>

        <section className="rounded-[28px] bg-[linear-gradient(135deg,rgba(139,92,246,0.25),rgba(34,211,238,0.12))] p-6 ring-1 ring-white/10 sm:p-7">
          <h3 className="font-semibold text-white">{dict.appTitle}</h3>
          <p className="mt-1.5 text-sm/6 text-white/65">{dict.appBody}</p>
          <ButtonLink href={`/${lang}#download`} className="mt-5">
            {dict.getApp}
            <ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
          </ButtonLink>
        </section>
      </div>
    </div>
  );
}
