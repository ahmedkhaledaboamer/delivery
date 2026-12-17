import Link from "next/link";
import { en } from "@/i18n/dictionaries/en";
import { ar } from "@/i18n/dictionaries/ar";

/** 404 inside /en or /ar. It can't read the URL's language, so it shows both. */
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="display text-8xl font-semibold text-gradient">404</p>
        <h1 className="mt-6 text-2xl font-semibold text-white">{en.notFound.title}</h1>
        <p className="mt-2 text-white/55">{en.notFound.body}</p>
        <p dir="rtl" lang="ar" className="mt-6 text-xl font-semibold text-white">
          {ar.notFound.title}
        </p>
        <p dir="rtl" lang="ar" className="mt-1 text-white/55">
          {ar.notFound.body}
        </p>
        <div className="mt-10 flex justify-center gap-3">
          <Link href="/en" className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-medium text-night-900">
            {en.notFound.cta}
          </Link>
          <Link href="/ar" lang="ar" className="glass inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-white">
            {ar.notFound.cta}
          </Link>
        </div>
      </div>
    </main>
  );
}
