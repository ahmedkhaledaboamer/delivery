import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { Footer } from "./footer";
import { Navbar } from "./navbar";

/** Frame of every page other than the home page: skip link, navbar, main, footer. */
export function SubPage({
  lang,
  t,
  path,
  children,
}: {
  lang: Locale;
  t: Dictionary;
  /** Path without the language, e.g. "/privacy" (used by the language switcher and the nav links). */
  path: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-white px-4 py-2 text-sm font-medium text-night-900 focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t.nav.skip}
      </a>
      <Navbar lang={lang} dict={t.nav} path={path} />
      <main id="main" className="relative isolate">
        {children}
      </main>
      <Footer lang={lang} dict={t.footer} nav={t.nav} path={path} />
    </>
  );
}
