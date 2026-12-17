# APEX AORA — Delivery platform

Monorepo for the APEX AORA on-demand delivery service (Dubai).

| Folder | What | Stack |
|---|---|---|
| [`mobile/`](mobile/) | Customer + rider mobile app | Expo SDK 58 · Expo Router · NativeWind · Redux Toolkit · TanStack Query |
| [`dashboard/`](dashboard/) | Admin web dashboard (frontend only, sample data) | Vite · React 19 · Tailwind CSS v4 · React Router · TanStack Query · Recharts · Leaflet |
| [`website/`](website/) | Public marketing site (English + Arabic) with a live quote & delivery simulator | Next.js 16 · React 19 · Tailwind CSS v4 · Motion · Leaflet |

Each project is independent — install and run it from its own folder.

There is no backend yet. Each project runs on its own sample data, so an order placed in the app does not appear in the dashboard. The pricing and promo-code rules are copied into each project; see [`AGENTS.md`](AGENTS.md) for the list to keep in sync.

## Mobile app

```bash
cd mobile
npm install
npx expo start
```

See [`mobile/README.md`](mobile/README.md).

## Admin dashboard

```bash
cd dashboard
npm install
npm run dev        # http://localhost:5173
```

Sign in with any email and password (there is no backend yet, so the data is generated in the browser). Unknown emails sign in as the owner. To try each role (owner, admin, dispatcher, support, finance), use the demo accounts listed on the login page.
See [`dashboard/README.md`](dashboard/README.md).

## Website

```bash
cd website
npm install
npm run dev        # http://localhost:3000
```

See [`website/README.md`](website/README.md).
