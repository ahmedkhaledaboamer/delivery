<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# APEX AORA — Marketing website

Public landing page for the delivery service (the app is in `../mobile`, the admin console in `../dashboard`).
See `README.md` for the section map, the live quote studio and the pre-launch checklist.

## Rules

- **Text:** never hard-code visible copy. Add it to `src/i18n/dictionaries/en.ts` **and** `ar.ts` (Modern Standard
  Arabic, natural for UAE readers; keep "APEX AORA" in Latin letters). Server components call `getDictionary(lang)`
  and pass the slice they need to client components as props.
- **RTL:** logical utilities only (`ms-/me-/ps-/pe-`, `start-/end-`, `text-start/end`, `border-s/e`); directional
  icons get `rtl:rotate-180`; phone numbers, codes and emails get `dir="ltr"`. No negative letter-spacing on Arabic
  (`.display` already handles it).
- **Numbers & money:** `makeFormat(lang)` from `src/lib/format.ts` (`AED 41` / `41 د.إ.‏`, Latin digits).
- **Pricing:** `src/lib/pricing.ts` must match `mobile/src/lib/pricing.ts` and `mobile/src/lib/geo.ts` (and the
  dashboard's pricing settings): base + per-km, Express ×1.5, shopping +20, minimum fee 15, cancellation fee 5 after a
  rider is assigned, prices include 5% VAT. Change them together. Copy that mentions prices uses `{placeholders}`
  filled from these constants — don't type amounts into the dictionaries.
- **Cache Components is on:** pages are prerendered. Don't read the clock, `Math.random()` or request data in a
  Server Component without following the docs (`node_modules/next/dist/docs/app/guides/migrating-to-cache-components.md`).
- **Look & feel:** dark only. Tokens in `src/app/globals.css` (`night-*`, `brand-*`, `aqua`, `magenta`); helpers
  `.glass`, `.ring-gradient`, `.text-gradient`, `.display`, `.container-x`. Every animation respects reduced motion.
- **Speed (keep the home page smooth on a mid-range phone):** no animation library. Scroll entrances are `<Reveal>`
  (a server component: CSS animation started by `PageEffects` when it scrolls into view); other motion is CSS or
  `src/lib/tween.ts`. Animate only `transform`/`opacity`. Soft glows are `.glow` (radial gradient), never
  `filter: blur()` on big elements; frosted glass is opt-in (`.glass-blur`) and only for small fixed UI. Below-the-fold
  sections get `.cv-auto` with a `[--cv-h:…]` height estimate. Heavy client code (the map, the lead form) loads
  near the viewport or on demand. Give every `next/image` real `sizes`.
- **SEO:** each page's `generateMetadata` returns `pageMetadata()` (`src/lib/seo.ts`: canonical, hreflang, social
  cards); titles ≤ 60 characters, descriptions 120–160. Subpages add `breadcrumbJsonLd()`.
- Leaflet overrides in `globals.css` need higher specificity than `leaflet.css` (it loads later, with the map chunk).
- **Pages other than home** render inside `SubPage` (`src/components/layout/sub-page.tsx`) with their `path`, so the
  navbar, footer and language switcher link correctly. Dictionary links are `#section` or `/page`; render them through
  `localHref()` (`src/lib/links.ts`).
- **Lead forms:** rules live in `src/lib/leads.ts` and run both in the browser and in the Server Action
  (`src/lib/lead-action.ts`). Never show "sent" unless the webhook accepted the lead.
- **Share image:** Arabic text in `src/app/[lang]/opengraph-image.tsx` must go through `<Words>` (the renderer can't
  lay out RTL text by itself). Check the PNG after any change.
- **Tracking** (`src/lib/tracking.ts`) is demo data until the API exists; keep the `TrackedOrder` shape.

Run `npm run lint` and `npm run build` before declaring a task done.
