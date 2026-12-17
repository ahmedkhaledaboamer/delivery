"use client";

import { Globe, Menu, PackageSearch, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { localHref } from "@/lib/links";
import { Logo } from "@/components/ui/logo";

type Props = {
  lang: Locale;
  dict: Dictionary["nav"];
  /** Path of the current page without the language ("/privacy"). Leave out on the home page. */
  path?: string;
};

/** In-page "#…" links stay plain anchors; links to other pages use Next's client navigation. */
function NavAnchor({ href, ...rest }: React.ComponentProps<"a"> & { href: string }) {
  return href.startsWith("#") ? <a href={href} {...rest} /> : <Link href={href} {...rest} />;
}

export function Navbar({ lang, dict, path }: Props) {
  const onHome = !path;
  const to = (href: string) => localHref(lang, href, onHome);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");

  // Solid navbar once the page has scrolled a little. Passive listener; React skips the render when the
  // value doesn't change, so this costs nothing while scrolling.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { id: "services", label: dict.services },
    { id: "how", label: dict.how },
    { id: "quote", label: dict.quote },
    { id: "business", label: dict.business },
    { id: "riders", label: dict.riders },
    { id: "faq", label: dict.faq },
  ];

  // Highlight the link of the section in the middle of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const id of onHome ? ["top", "services", "how", "quote", "app", "business", "riders", "reviews", "faq", "download"] : []) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [onHome]);

  const other: Locale = lang === "en" ? "ar" : "en";
  const rememberLanguage = () => {
    document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Reading progress: a CSS scroll-driven animation (globals.css `.scroll-progress`). */}
      <div aria-hidden className="scroll-progress absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand-500 via-magenta to-aqua" />
      <div className="container-x pt-3">
        <nav
          className={cn(
            "flex h-14 items-center justify-between gap-4 rounded-2xl ps-4 pe-2 transition-all duration-500 ease-out-expo",
            scrolled || open
              ? "glass glass-blur shadow-[0_10px_40px_-12px_rgba(0,0,0,0.6)]"
              : "border border-transparent bg-transparent",
          )}
        >
          <NavAnchor href={onHome ? "#top" : `/${lang}`} aria-label={dict.home} className="shrink-0" onClick={() => setOpen(false)}>
            <Logo />
          </NavAnchor>

          <ul className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <li key={l.id}>
                <NavAnchor
                  href={to(`#${l.id}`)}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-sm transition-colors",
                    active === l.id ? "text-white" : "text-white/60 hover:text-white",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-0 -z-10 rounded-full bg-white/[0.08] transition-opacity duration-300",
                      active === l.id ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {l.label}
                </NavAnchor>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5">
            <Link
              href={`/${lang}/track`}
              aria-label={dict.track}
              aria-current={path === "/track" ? "page" : undefined}
              className={cn(
                "hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm transition hover:bg-white/[0.08] hover:text-white sm:inline-flex",
                path === "/track" ? "bg-white/[0.08] text-white" : "text-white/75",
              )}
            >
              <PackageSearch className="size-4" />
              <span className="hidden xl:inline">{dict.track}</span>
            </Link>
            <Link
              href={`/${other}${path ?? ""}`}
              hrefLang={other}
              lang={other}
              onClick={rememberLanguage}
              aria-label={dict.switchToLabel}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-white/75 transition hover:bg-white/[0.08] hover:text-white"
            >
              <Globe className="size-4" />
              {dict.switchTo}
            </Link>
            <NavAnchor
              href={to("#download")}
              className="hidden h-10 items-center rounded-full bg-white px-4 text-sm font-medium text-night-900 transition hover:bg-brand-100 sm:inline-flex"
            >
              {dict.getApp}
            </NavAnchor>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? dict.close : dict.menu}
              className="inline-flex size-10 items-center justify-center rounded-full text-white/80 transition hover:bg-white/[0.08] lg:hidden"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>

        {open && (
          <div id="mobile-menu" className="glass glass-blur enter-drop mt-2 origin-top rounded-2xl p-2 lg:hidden">
            <ul className="grid gap-0.5">
              {links.map((l) => (
                <li key={l.id}>
                  <NavAnchor
                    href={to(`#${l.id}`)}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl px-4 py-3 text-[15px] text-white/80 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    {l.label}
                  </NavAnchor>
                </li>
              ))}
              <li>
                <Link
                  href={`/${lang}/track`}
                  onClick={() => setOpen(false)}
                  aria-current={path === "/track" ? "page" : undefined}
                  className="flex items-center gap-2 rounded-xl px-4 py-3 text-[15px] text-white/80 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <PackageSearch className="size-4 text-aqua" />
                  {dict.track}
                </Link>
              </li>
            </ul>
            <NavAnchor
              href={to("#download")}
              onClick={() => setOpen(false)}
              className="mt-2 flex h-12 items-center justify-center rounded-xl bg-white text-[15px] font-medium text-night-900"
            >
              {dict.getApp}
            </NavAnchor>
          </div>
        )}
      </div>
    </header>
  );
}
