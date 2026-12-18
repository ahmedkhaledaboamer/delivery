"use client";

import { LoaderCircle, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { LEAD_HASH, type LeadKind } from "@/lib/leads";

// The form (fields, validation, Server Action) is only downloaded the first time a dialog opens.
const LeadForm = dynamic(() => import("./lead-form").then((m) => m.LeadForm), {
  ssr: false,
  loading: () => (
    <div className="grid h-64 place-items-center">
      <LoaderCircle className="size-6 animate-spin text-brand-300" />
    </div>
  ),
});

/*
 * The lead forms open as modal dialogs when the URL hash is #apply-rider or #apply-business, so any link can open
 * them: the section CTAs ("#apply-rider"), the footer, and links from other pages ("/en#apply-rider").
 */

const HASH_EVENT = "lead-hash";
const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(HASH_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(HASH_EVENT, onChange);
  };
};
const readHash = () => window.location.hash;

function clearHash() {
  if (!Object.values(LEAD_HASH).includes(window.location.hash)) return;
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new Event(HASH_EVENT));
}

function LeadDialog({ kind, open, lang, dict }: { kind: LeadKind; open: boolean; lang: Locale; dict: Dictionary["leads"] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const titleId = `lead-${kind}-title`;
  const copy = kind === "rider" ? dict.rider : dict.business;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={clearHash}
      // Close on a click on the backdrop (press and release both outside the panel).
      onPointerDown={(e) => (pressedOutside.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (pressedOutside.current && e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="lead-dialog m-auto max-h-[min(92dvh,900px)] w-[calc(100%-2rem)] max-w-xl overflow-visible bg-transparent p-0 text-white backdrop:bg-night-950/75 backdrop:backdrop-blur-sm max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none"
    >
      <div className="ring-gradient flex max-h-[inherit] flex-col overflow-hidden rounded-[28px] bg-night-900 shadow-[0_40px_120px_-30px_rgba(124,58,237,0.55)] max-sm:h-full max-sm:rounded-none">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-6 pt-6 pb-5 sm:px-8">
          <div>
            <h2 id={titleId} className="display text-2xl font-semibold text-white">
              {copy.title}
            </h2>
            <p className="mt-1.5 text-sm/6 text-white/55">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={dict.close}
            className="-me-2 flex size-10 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/[0.08] hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="relative overflow-y-auto overscroll-contain px-6 py-6 sm:px-8">
          {/* Remounted each time it opens, so a finished form starts fresh. */}
          {open && <LeadForm kind={kind} lang={lang} dict={dict} onDone={() => ref.current?.close()} />}
        </div>
      </div>
    </dialog>
  );
}

export function LeadDialogs({ lang, dict }: { lang: Locale; dict: Dictionary["leads"] }) {
  const hash = useSyncExternalStore(subscribe, readHash, () => "");
  return (
    <>
      <LeadDialog kind="rider" open={hash === LEAD_HASH.rider} lang={lang} dict={dict} />
      <LeadDialog kind="business" open={hash === LEAD_HASH.business} lang={lang} dict={dict} />
    </>
  );
}
