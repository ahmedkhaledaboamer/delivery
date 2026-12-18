import { ArrowUp, Globe } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { fill } from "@/lib/format";
import { localHref } from "@/lib/links";
import { CONTACT, COPYRIGHT_YEAR, SOCIAL } from "@/lib/site";
import { InstagramIcon, LinkedInIcon, XIcon } from "@/components/ui/brand-icons";
import { Logo } from "@/components/ui/logo";

type Props = {
  lang: Locale;
  dict: Dictionary["footer"];
  nav: Dictionary["nav"];
  /** Path of the current page without the language ("/privacy"). Leave out on the home page. */
  path?: string;
};

export function Footer({ lang, dict, nav, path }: Props) {
  const other: Locale = lang === "en" ? "ar" : "en";
  const onHome = !path;
  const socials = [
    { href: SOCIAL.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: SOCIAL.x, label: "X", Icon: XIcon },
    { href: SOCIAL.linkedin, label: "LinkedIn", Icon: LinkedInIcon },
  ];

  return (
    <footer className="cv-auto relative border-t border-white/[0.07] pt-16 pb-10 [--cv-h:900px] lg:[--cv-h:420px]">
      <div aria-hidden className="absolute inset-x-0 top-0 mx-auto h-px max-w-3xl bg-gradient-to-r from-transparent via-brand-400/60 to-transparent" />
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo size="lg" />
            <p className="mt-5 max-w-xs text-sm/6 text-white/55">{dict.tagline}</p>
            <div className="mt-6 flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex size-10 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:border-white/25 hover:text-white"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {dict.columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-sm font-semibold text-white">{col.title}</h2>
                <ul className="mt-4 grid gap-3 text-sm">
                  {col.links.map((l) => {
                    const href = localHref(lang, l.href, onHome);
                    const className = "text-white/55 transition hover:text-white";
                    return (
                      <li key={l.label}>
                        {href.startsWith("#") ? (
                          <a href={href} className={className}>
                            {l.label}
                          </a>
                        ) : (
                          <Link href={href} className={className} aria-current={l.href === path ? "page" : undefined}>
                            {l.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ))}
            <div>
              <h2 className="text-sm font-semibold text-white">{dict.contact}</h2>
              <ul className="mt-4 grid gap-3 text-sm text-white/55">
                <li>
                  <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} dir="ltr" className="transition hover:text-white">
                    {CONTACT.phone}
                  </a>
                </li>
                <li>
                  <a href={`mailto:${CONTACT.email}`} dir="ltr" className="transition hover:text-white">
                    {CONTACT.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col-reverse items-center justify-between gap-5 border-t border-white/[0.07] pt-8 text-xs text-white/55 sm:flex-row">
          <p>
            {fill(dict.rights, { year: COPYRIGHT_YEAR })} · {dict.madeIn}
          </p>
          <div className="flex items-center gap-2">
            <Link
              href={`/${other}${path ?? ""}`}
              hrefLang={other}
              lang={other}
              aria-label={nav.switchToLabel}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-white/70 transition hover:text-white"
            >
              <Globe className="size-3.5" />
              {nav.switchTo}
            </Link>
            <a
              href="#top"
              aria-label={dict.backToTop}
              className="flex size-9 items-center justify-center rounded-full border border-white/10 text-white/70 transition hover:-translate-y-0.5 hover:text-white"
            >
              <ArrowUp className="size-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
