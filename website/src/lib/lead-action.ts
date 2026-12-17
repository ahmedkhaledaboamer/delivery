"use server";

import { hasLocale } from "@/i18n/config";
import { HONEYPOT, parseLead, type LeadErrors, type LeadKind } from "./leads";
import { zoneById } from "./zones";

export type LeadResult =
  /** Delivered to LEADS_WEBHOOK_URL. */
  | { status: "sent" }
  /** No webhook configured: the browser opens the visitor's email app instead. Nothing was sent. */
  | { status: "fallback" }
  | { status: "invalid"; errors: LeadErrors }
  | { status: "failed" };

/**
 * Receives a website lead form. Public and unauthenticated, so everything is re-validated here.
 *
 * When LEADS_WEBHOOK_URL is set (Formspree, Zapier, Make, a Google Apps Script web app…), the lead is POSTed there
 * as JSON. Without it there is nowhere to deliver the lead, so the browser falls back to the visitor's email app.
 */
export async function submitLead(formData: FormData): Promise<LeadResult> {
  const kind = formData.get("kind");
  if (kind !== "rider" && kind !== "business") return { status: "failed" };
  // Bot trap: never deliver, never confirm.
  if (formData.get(HONEYPOT)) return { status: "failed" };

  const get = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const { lead, errors } = parseLead(kind as LeadKind, get);
  if (!lead) return { status: "invalid", errors };

  const url = process.env.LEADS_WEBHOOK_URL;
  if (!url) return { status: "fallback" };

  const lang = get("lang");
  const payload = {
    ...lead,
    ...(lead.kind === "rider" ? { zoneName: zoneById(lead.zone).name.en } : {}),
    source: "website",
    language: hasLocale(lang) ? lang : "en",
    submittedAt: new Date().toISOString(),
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`[leads] webhook answered ${res.status} for a ${lead.kind} lead`);
      return { status: "failed" };
    }
    return { status: "sent" };
  } catch (error) {
    console.error(`[leads] webhook request failed for a ${lead.kind} lead`, error);
    return { status: "failed" };
  }
}
