# APEX AORA — Admin dashboard

Web admin console for the APEX AORA delivery platform: live operations, orders, riders, customers,
partner stores, finance, promotions, support and settings — in English and Arabic (RTL), light and dark.

> **Frontend only.** There is no backend yet. `src/api/seed.ts` generates realistic, deterministic
> sample data (60 days of Dubai deliveries) and `src/api/mock.ts` imitates the API. Sign in with any
> password: a team member's email (listed on the sign-in page, one per role) signs in with that role,
> any other email signs in as the owner.

## Run

```bash
npm install
npm run dev         # http://localhost:5173
npm run build       # production build in dist/
npm run preview     # serve the build
npm run typecheck
npm run lint
```

Not for search engines: the page carries `noindex, nofollow` and `robots.txt` disallows crawling. When you
host it, also send the header `X-Robots-Tag: noindex, nofollow` for every path (robots.txt alone doesn't keep
a linked URL out of results).

## Pages

| Route | Page |
|---|---|
| `/login` | Sign in |
| `/` | Overview — KPIs, revenue/orders trend, service mix, live operations, busiest hours, top zones & riders |
| `/orders`, `/orders/:id` | Orders list with filters, new order (phone orders, live fare with VAT), order details (timeline, route map, assign rider, cancel with optional fee, refunds) |
| `/live` | Live dispatch map (riders and active orders, refreshes every few seconds) |
| `/riders`, `/riders/:id` | Rider list (expiring-documents filter), rider profile (performance, earnings, document viewer and review) |
| `/customers` | Customers, loyalty tiers, block/unblock, wallet credit |
| `/stores` | Partner stores, approvals |
| `/finance` | Gross volume, payouts, refunds, VAT collected, transactions, rider payouts |
| `/promotions` | Promo codes and campaigns (create, edit, pause, delete) |
| `/broadcasts` | Push notifications to customers, riders or stores (EN + AR, scheduling, phone preview, history) |
| `/support` | Support tickets inbox |
| `/settings` | General (incl. TRN), pricing, zones, team, activity log, notifications, appearance |

Each team role sees only what it may use (`src/lib/permissions.ts`); other pages show a "no access" state.

Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> anywhere to search orders, riders, customers, stores and tickets.

## Connecting a real backend

Screens only use the hooks in `src/api/hooks.ts`. Replace the function bodies in `src/api/mock.ts`
with real HTTP calls that return the shapes in `src/api/types.ts` — nothing else needs to change.
The backend must also enforce the role matrix in `src/lib/permissions.ts`, write the activity log
(`audit(...)` calls in `mock.ts`), and send broadcasts through the push service (see `sendBroadcast`).

## Conventions

See [`AGENTS.md`](AGENTS.md) (structure, i18n/RTL rules, design tokens, chart rules).
