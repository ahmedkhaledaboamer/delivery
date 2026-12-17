import { ChevronDown } from "lucide-react";
import type { Dictionary } from "@/i18n";
import { intlLocale, type Locale } from "@/i18n/config";
import { fill, makeFormat } from "@/lib/format";
import { CANCELLATION_FEE, MINIMUM_FEE, PERSONAL_SHOPPING_FEE } from "@/lib/pricing";
import { CONTACT, LEGAL_UPDATED } from "@/lib/site";
import { Aurora } from "@/components/sections/hero";
import { Eyebrow } from "@/components/ui/section-heading";

type Doc = Dictionary["legal"]["privacy"] | Dictionary["legal"]["terms"];
type Section = Doc["sections"][number];

/*
 * Long-form legal page (privacy policy, terms of service).
 * The texts live in the dictionaries (legal.privacy / legal.terms) and are a starting point based on the app's own
 * wording: a lawyer must review both languages before launch.
 */
export function LegalPage({ lang, legal, doc }: { lang: Locale; legal: Dictionary["legal"]; doc: Doc }) {
  const f = makeFormat(lang);
  // Email and phone are wrapped in left-to-right isolates so they read correctly inside Arabic sentences.
  const ltr = (s: string) => `\u2066${s}\u2069`;
  const vars = {
    email: ltr(CONTACT.email),
    phone: ltr(CONTACT.phone),
    min: f.money(MINIMUM_FEE),
    cancel: f.money(CANCELLATION_FEE),
    shopping: f.money(PERSONAL_SHOPPING_FEE),
  };
  // A fixed date (no clock read), formatted for the page's language.
  const updated = new Intl.DateTimeFormat(intlLocale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dubai" }).format(
    new Date(`${LEGAL_UPDATED}T12:00:00+04:00`),
  );
  const sections: Section[] = doc.sections;

  const toc = (
    <ol className="grid gap-1 text-sm">
      {sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`} className="flex gap-2.5 rounded-lg px-2 py-1.5 text-white/55 transition hover:bg-white/[0.05] hover:text-white">
            <span className="w-5 shrink-0 text-end text-white/50 tabular-nums">{i + 1}</span>
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <section id="top" className="relative isolate overflow-hidden pt-32 pb-14 sm:pt-40 sm:pb-20">
        <Aurora className="opacity-60" height="h-[28rem] md:h-[30rem]" />
        <div aria-hidden className="grid-bg absolute inset-0 -z-10" />
        <div className="container-x max-w-4xl text-center">
          <Eyebrow>{legal.eyebrow}</Eyebrow>
          <h1 className="display mt-5 text-4xl/[1.08] font-semibold text-white sm:text-6xl/[1.04]">{doc.title}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base/7 text-white/60 sm:text-lg/8">{doc.intro}</p>
          <p className="mt-6 text-sm text-white/55">{fill(legal.updated, { date: updated })}</p>
        </div>
      </section>

      <div className="container-x grid max-w-6xl gap-10 pb-24 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16 sm:pb-32">
        {/* Contents: sticky sidebar on large screens, collapsible on phones. */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <nav aria-label={legal.contents} className="hidden lg:block">
            <p className="mb-3 px-2 text-xs font-medium tracking-wide text-white/55 uppercase">{legal.contents}</p>
            {toc}
          </nav>
          <details className="glass group rounded-2xl lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-medium text-white [&::-webkit-details-marker]:hidden">
              {legal.contents}
              <ChevronDown className="size-4 text-white/50 transition group-open:rotate-180" />
            </summary>
            <nav aria-label={legal.contents} className="px-3 pb-4">
              {toc}
            </nav>
          </details>
        </aside>

        <article className="min-w-0">
          <div className="grid gap-12">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-28">
                <h2 id={`${s.id}-title`} className="flex items-baseline gap-3 text-xl font-semibold text-white sm:text-2xl">
                  <span className="text-base text-brand-300 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {s.title}
                </h2>
                <div className="mt-4 grid gap-4 text-[15px]/7 text-white/65">
                  {"body" in s && s.body?.map((p) => <p key={p}>{fill(p, vars)}</p>)}
                  {"list" in s && s.list && (
                    <ul className="grid gap-2.5">
                      {s.list.map((item) => (
                        <li key={item} className="flex gap-3">
                          <span aria-hidden className="mt-[11px] size-1.5 shrink-0 rounded-full bg-gradient-to-r from-brand-400 to-aqua" />
                          <span>{fill(item, vars)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {"after" in s && s.after?.map((p) => <p key={p}>{fill(p, vars)}</p>)}
                </div>
              </section>
            ))}
          </div>

          <div className="ring-gradient mt-16 rounded-3xl bg-night-800/70 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-white">{legal.questions}</h2>
            <p className="mt-2 text-sm/6 text-white/60">
              {legal.questionsBody.split(/(\{email\}|\{phone\})/).map((part, i) =>
                part === "{email}" ? (
                  <a key={i} href={`mailto:${CONTACT.email}`} dir="ltr" className="text-white underline underline-offset-2 hover:text-brand-200">
                    {CONTACT.email}
                  </a>
                ) : part === "{phone}" ? (
                  <a key={i} href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} dir="ltr" className="text-white underline underline-offset-2 hover:text-brand-200">
                    {CONTACT.phone}
                  </a>
                ) : (
                  part
                ),
              )}
            </p>
          </div>
        </article>
      </div>
    </>
  );
}
