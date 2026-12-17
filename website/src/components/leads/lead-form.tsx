"use client";

import { Bike, CarFront, CircleAlert, CircleCheck, LoaderCircle, Mail, Send } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { fill } from "@/lib/format";
import { submitLead } from "@/lib/lead-action";
import { BUSINESS_TYPES, HONEYPOT, parseLead, VOLUMES, type Lead, type LeadErrors, type LeadKind } from "@/lib/leads";
import { CONTACT } from "@/lib/site";
import { ZONES, zoneById } from "@/lib/zones";
import { ChoiceGroup, controlClass, Field, Select } from "./fields";

type Dict = Dictionary["leads"];
type Status = "idle" | "sent" | "fallback" | "failed";

/** The lead as a readable email, in the visitor's language (used when no webhook is configured). */
function mailtoFor(lead: Lead, lang: Locale, d: Dict) {
  const line = (label: string, value: string) => `${label}: ${value || "—"}`;
  const yesNo = (v: "yes" | "no") => (v === "yes" ? d.rider.yes : d.rider.no);
  const lines =
    lead.kind === "rider"
      ? [
          line(d.fields.fullName, lead.fullName),
          line(d.fields.phone, lead.phone),
          line(d.fields.email, lead.email),
          line(d.rider.vehicle, d.rider[lead.vehicle]),
          line(d.rider.zone, zoneById(lead.zone).name[lang]),
          line(d.rider.licence, yesNo(lead.licence)),
          line(d.rider.emiratesId, yesNo(lead.emiratesId)),
        ]
      : [
          line(d.business.company, lead.company),
          line(d.business.contactName, lead.contactName),
          line(d.fields.phone, lead.phone),
          line(d.fields.email, lead.email),
          line(d.business.type, d.business.types[lead.businessType]),
          line(d.business.volume, d.business.volumes[lead.volume]),
          line(d.business.message, lead.message),
        ];
  const subject =
    lead.kind === "rider" ? fill(d.rider.mailSubject, { name: lead.fullName }) : fill(d.business.mailSubject, { company: lead.company });
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

const readForm = (form: HTMLFormElement) => {
  const data = new FormData(form);
  const get = (name: string) => {
    const v = data.get(name);
    return typeof v === "string" ? v.trim() : "";
  };
  return { data, get };
};

type Props = { kind: LeadKind; lang: Locale; dict: Dict; onDone: () => void };

/** "Apply to ride" / "Delivery for your business" form. Validates here, then again in the Server Action. */
export function LeadForm({ kind, lang, dict: d, onDone }: Props) {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [mailto, setMailto] = useState("");
  const [pending, startTransition] = useTransition();

  const err = (name: string) => {
    const code = errors[name];
    return code ? d.errors[code] : undefined;
  };

  const showErrors = (next: LeadErrors) => {
    setErrors(next);
    // Move focus to the first field that needs fixing.
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]');
      first?.focus();
    });
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { data, get } = readForm(form);
    const local = parseLead(kind, get);
    if (!local.lead) return showErrors(local.errors);
    const lead = local.lead;
    setErrors({});
    setStatus("idle");

    startTransition(async () => {
      const result = await submitLead(data);
      if (result.status === "invalid") return showErrors(result.errors);
      if (result.status === "sent") form.reset();
      if (result.status === "fallback") {
        const href = mailtoFor(lead, lang, d);
        setMailto(href);
        window.location.href = href;
      }
      setStatus(result.status);
    });
  };

  if (status === "sent" || status === "fallback") {
    const sent = status === "sent";
    const [before, after] = d.fallback.manual.split("{email}");
    return (
      <div role="status" className="grid justify-items-center gap-4 py-6 text-center">
        <span
          className={
            sent
              ? "flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-aqua text-night-900 shadow-[0_0_30px_rgba(52,211,153,0.5)]"
              : "flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-aqua text-white shadow-[0_0_30px_rgba(139,92,246,0.5)]"
          }
        >
          {sent ? <CircleCheck className="size-7" /> : <Mail className="size-6" />}
        </span>
        <h3 className="text-xl font-semibold text-white">{sent ? d.sent.title : d.fallback.title}</h3>
        <p className="max-w-sm text-sm/6 text-white/60">{sent ? d.sent.body : d.fallback.body}</p>
        {sent ? (
          <button
            type="button"
            onClick={onDone}
            className="mt-2 inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-medium text-night-900 transition hover:bg-brand-100"
          >
            {d.sent.done}
          </button>
        ) : (
          <>
            <a
              href={mailto}
              className="mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-night-900 transition hover:bg-brand-100"
            >
              <Mail className="size-4" />
              {d.fallback.reopen}
            </a>
            <p className="text-xs text-white/55">
              {before}
              <a href={`mailto:${CONTACT.email}`} dir="ltr" className="text-white/75 underline underline-offset-2 hover:text-white">
                {CONTACT.email}
              </a>
              {after}
            </p>
          </>
        )}
      </div>
    );
  }

  const hasErrors = Object.keys(errors).length > 0;
  const [consentBefore, consentAfter] = d.consent.split("{privacy}");
  const [failedBefore, failedAfter] = d.failed.split("{email}");

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="grid gap-5">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="lang" value={lang} />
      {/* Bot trap: hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -start-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {hasErrors && (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200 ring-1 ring-rose-400/30">
          <CircleAlert className="size-4 shrink-0" />
          {d.errorsTitle}
        </p>
      )}

      {kind === "rider" ? (
        <>
          <Field id={id("fullName")} label={d.fields.fullName} error={err("fullName")}>
            {(a) => <input {...a} name="fullName" autoComplete="name" maxLength={80} className={`${controlClass} h-12`} />}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id={id("phone")} label={d.fields.phone} error={err("phone")}>
              {(a) => (
                <input
                  {...a}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  placeholder="+971 50 123 4567"
                  maxLength={24}
                  className={`${controlClass} h-12 text-start rtl:text-end`}
                />
              )}
            </Field>
            <Field id={id("email")} label={d.fields.email} hint={d.optional} error={err("email")}>
              {(a) => (
                <input {...a} name="email" type="email" autoComplete="email" dir="ltr" maxLength={120} className={`${controlClass} h-12 rtl:text-end`} />
              )}
            </Field>
          </div>
          <ChoiceGroup
            id={id("vehicle")}
            name="vehicle"
            legend={d.rider.vehicle}
            error={err("vehicle")}
            options={[
              { value: "motorcycle", label: d.rider.motorcycle, icon: <Bike className="size-4" /> },
              { value: "car", label: d.rider.car, icon: <CarFront className="size-4" /> },
            ]}
          />
          <Field id={id("zone")} label={d.rider.zone} error={err("zone")}>
            {(a) => (
              <Select {...a} name="zone" placeholder={d.rider.zonePlaceholder} options={ZONES.map((z) => ({ value: z.id, label: z.name[lang] }))} />
            )}
          </Field>
          <ChoiceGroup
            id={id("licence")}
            name="licence"
            legend={d.rider.licence}
            error={err("licence")}
            options={[
              { value: "yes", label: d.rider.yes },
              { value: "no", label: d.rider.no },
            ]}
          />
          <ChoiceGroup
            id={id("emiratesId")}
            name="emiratesId"
            legend={d.rider.emiratesId}
            error={err("emiratesId")}
            options={[
              { value: "yes", label: d.rider.yes },
              { value: "no", label: d.rider.no },
            ]}
          />
        </>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id={id("company")} label={d.business.company} error={err("company")}>
              {(a) => <input {...a} name="company" autoComplete="organization" maxLength={100} className={`${controlClass} h-12`} />}
            </Field>
            <Field id={id("contactName")} label={d.business.contactName} error={err("contactName")}>
              {(a) => <input {...a} name="contactName" autoComplete="name" maxLength={80} className={`${controlClass} h-12`} />}
            </Field>
            <Field id={id("phone")} label={d.fields.phone} error={err("phone")}>
              {(a) => (
                <input
                  {...a}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  placeholder="+971 50 123 4567"
                  maxLength={24}
                  className={`${controlClass} h-12 rtl:text-end`}
                />
              )}
            </Field>
            <Field id={id("email")} label={d.fields.email} error={err("email")}>
              {(a) => (
                <input {...a} name="email" type="email" autoComplete="email" dir="ltr" maxLength={120} className={`${controlClass} h-12 rtl:text-end`} />
              )}
            </Field>
            <Field id={id("businessType")} label={d.business.type} error={err("businessType")}>
              {(a) => (
                <Select
                  {...a}
                  name="businessType"
                  placeholder={d.business.typePlaceholder}
                  options={BUSINESS_TYPES.map((v) => ({ value: v, label: d.business.types[v] }))}
                />
              )}
            </Field>
            <Field id={id("volume")} label={d.business.volume} error={err("volume")}>
              {(a) => (
                <Select
                  {...a}
                  name="volume"
                  placeholder={d.business.volumePlaceholder}
                  options={VOLUMES.map((v) => ({ value: v, label: d.business.volumes[v] }))}
                />
              )}
            </Field>
          </div>
          <Field id={id("message")} label={d.business.message} hint={d.optional} error={err("message")}>
            {(a) => (
              <textarea
                {...a}
                name="message"
                rows={3}
                maxLength={1000}
                placeholder={d.business.messagePlaceholder}
                className={`${controlClass} min-h-24 resize-y py-3`}
              />
            )}
          </Field>
        </>
      )}

      <div className="grid gap-1.5">
        <label className="flex cursor-pointer items-start gap-3 text-sm/6 text-white/65">
          <input
            type="checkbox"
            name="consent"
            id={id("consent")}
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent ? id("consent-error") : undefined}
            className="mt-1 size-4.5 shrink-0 cursor-pointer accent-brand-500"
          />
          <span>
            {consentBefore}
            <Link href={`/${lang}/privacy`} target="_blank" className="text-white underline underline-offset-2 hover:text-brand-200">
              {d.privacyLink}
            </Link>
            {consentAfter}
          </span>
        </label>
        {errors.consent && (
          <p id={id("consent-error")} className="text-xs text-rose-300">
            {err("consent")}
          </p>
        )}
      </div>

      {status === "failed" && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200 ring-1 ring-rose-400/30">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            {failedBefore}
            <a href={`mailto:${CONTACT.email}`} dir="ltr" className="underline underline-offset-2">
              {CONTACT.email}
            </a>
            {failedAfter}
          </span>
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="group relative inline-flex h-13 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#8b5cf6,#6d28d9_45%,#4f46e5)] text-[15px] font-medium text-white shadow-[0_10px_40px_-10px_rgba(139,92,246,0.9)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-progress disabled:brightness-90"
      >
        {pending ? (
          <>
            <LoaderCircle className="size-4.5 animate-spin" />
            {d.sending}
          </>
        ) : (
          <>
            <Send className="size-4 rtl:-scale-x-100" />
            {kind === "rider" ? d.rider.submit : d.business.submit}
          </>
        )}
      </button>
    </form>
  );
}
