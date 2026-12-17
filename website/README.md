# APEX AORA — Marketing website

Public website for the APEX AORA delivery service (Dubai), in **English and Arabic (RTL)**.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS v4 · Leaflet · lucide-react

```bash
npm install
cp .env.example .env.local   # optional, see "Configuration"
npm run dev     # http://localhost:3000  → redirects to /en or /ar
npm run lint
npm run build
npm start
```

## Pages

| URL | What | File |
|---|---|---|
| `/en`, `/ar` | Landing page (10 sections, below) | `src/app/[lang]/page.tsx` |
| `/en/track?code=APX-10428` | Order tracking for recipients (**demo data**, see below) | `src/app/[lang]/track/page.tsx` |
| `/en/privacy` | Privacy policy (also the URL for the app store listings — keep it stable) | `src/app/[lang]/privacy/page.tsx` |
| `/en/terms` | Terms of service | `src/app/[lang]/terms/page.tsx` |
| `/sitemap.xml`, `/robots.txt` | Generated from `src/app/sitemap.ts` and `src/app/robots.ts` | |
| `/en/opengraph-image/share` | Share image (1200 × 630) per language | `src/app/[lang]/opengraph-image.tsx` |

### Landing page sections

| # | Section | File |
|---|---|---|
| 1 | Hero (rotating headline, floating live cards) | `src/components/sections/hero.tsx` |
| 2 | Stats counters + Dubai coverage marquee | `stats.tsx` |
| 3 | Services bento (send, receive, shopping, stores, express, scheduled) | `services.tsx` |
| 4 | How it works | `how-it-works.tsx` |
| 5 | **Live quote studio** — signature feature | `quote/` |
| 6 | App showcase (animated phone with live tracking) | `app-showcase.tsx` |
| 7 | For business (dashboard mockup) + business inquiry form | `business.tsx` |
| 8 | Ride with us (rider recruitment) + rider application form | `riders.tsx` |
| 9 | Testimonials (marquee) | `testimonials.tsx` |
| 10 | FAQ + contact | `faq.tsx` |
| — | Download CTA, footer | `download-cta.tsx`, `src/components/layout/footer.tsx` |

### Live quote studio

Visitors pick a pickup and drop-off in Dubai (from the lists or by tapping the map), a vehicle and a speed, and get
the **same fare and ETA the mobile app computes** (`src/lib/pricing.ts` mirrors `mobile/src/lib/pricing.ts` and
`mobile/src/lib/geo.ts`). "Simulate this delivery" then plays the whole trip on a real map: finding a rider → rider
to pickup → parcel on the route with a live countdown → delivered + rating.
The map is Leaflet with Esri's dark basemap (no API key), loaded only in the browser (`src/components/map/route-map.tsx`,
shared with the tracking page).

Pricing rules shared with the app and the dashboard: base fee + per-km rate, Express +50%, personal shopping +AED 20,
**minimum fee AED 15**, **cancellation fee AED 5** (only after a rider is assigned), and all prices **include 5% VAT**
(the quote shows the VAT share). The FAQ, the rates strip and the terms read these numbers from `src/lib/pricing.ts`.

### Lead forms (rider application, business inquiry)

The "Apply to ride" and "Partner with us" buttons open accessible dialogs (native `<dialog>`). Any link to
`#apply-rider` or `#apply-business` opens them, also from other pages (`/en#apply-rider` — handy for ads).
Fields are checked in the browser and again in a Server Action (`src/lib/lead-action.ts`, rules in `src/lib/leads.ts`),
with a hidden honeypot field against bots.

- With `LEADS_WEBHOOK_URL` set, each lead is POSTed there as JSON (`kind`, the form fields, `language`, `submittedAt`).
  Works with Formspree, Zapier / Make webhooks, a Google Apps Script web app, etc.
- Without it, nothing can be delivered, so the form opens the visitor's email app with a prefilled message to
  `CONTACT.email` and tells them to press Send. The site never says "sent" unless the webhook accepted the lead.

### Order tracking page

`/[lang]/track` has an order-number search and shareable links (`?code=APX-10428`) for recipients who don't have the
app: status, arrival window, rider first name and vehicle, timeline and the route on the map.

**There is no backend yet, so it shows demo data:** `src/lib/tracking.ts` knows two sample orders (`APX-10428` on the
way, `APX-10390` delivered) and answers "not found" for everything else. To go live, replace `lookupOrder()` with a
call to the API, use an unguessable token in SMS links rather than the sequential order number, and remove the demo
hint (`track.demoHint` / `track.demoBadge` in the dictionaries).

### SEO

Per-page titles, descriptions, canonical and `hreflang` links and social cards (`src/lib/seo.ts`); `sitemap.xml`
with language alternates; `robots.txt`; `manifest.webmanifest` (`src/app/manifest.ts`, icons in `public/`); a
generated share image per language; Organization / WebSite / Service JSON-LD in the layout
(`src/app/[lang]/layout.tsx`), FAQPage on the home page (`faq.tsx`) and BreadcrumbList on the other pages. The share image uses Readex Pro (SIL Open Font License) from `assets/fonts`; Arabic
words are measured with `opentype.js` because the image renderer can't lay out right-to-left text on its own.

## Language

- Every page lives under `/en` or `/ar`. `src/proxy.ts` sends `/` to the visitor's language (cookie from the
  switcher first, then `Accept-Language`, then English). The switcher keeps you on the same page.
- Copy lives in `src/i18n/dictionaries/en.ts` and `ar.ts` (same shape, enforced by the `Dictionary` type).
- Layout flips automatically in Arabic: use logical utilities (`ms-/me-/ps-/pe-`, `start-/end-`, `text-start`) and
  `rtl:rotate-180` on directional icons.

## Configuration

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Production origin (canonical links, sitemap, robots, Open Graph, JSON-LD). Defaults to `http://localhost:3000`. |
| `LEADS_WEBHOOK_URL` | Server-only. Where the lead forms send their JSON. Empty → email fallback. |

## Before launch

- Replace the **sample figures** (stats, reviews, rider earnings, dashboard mockup numbers) with real ones — they are
  marked in `src/i18n/dictionaries/en.ts`.
- Fill in the real links and contact details in `src/lib/site.ts` (store listings, phone, email, WhatsApp, socials).
  The contact email and phone also appear in the legal pages, the forms' email fallback and the JSON-LD.
- Set `NEXT_PUBLIC_SITE_URL` to the production URL and `LEADS_WEBHOOK_URL` to the endpoint that should receive leads.
- **Legal review:** the privacy policy and terms (both languages, `legal` in the dictionaries) are a starting point
  based on the app's wording — have a UAE lawyer review them, then update `LEGAL_UPDATED` in `src/lib/site.ts`.
  If the company is VAT-registered, add its TRN wherever your accountant wants it shown (terms, receipts).
- Connect the **tracking page** to the API (see above) and remove the demo hint.
- If the pricing rules change in the app, update `src/lib/pricing.ts` too (or call the real quote API).
