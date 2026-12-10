# APEX AORA — Delivery platform

Monorepo for the APEX AORA on-demand delivery service (Dubai).

| Folder | What | Stack |
|---|---|---|
| [`mobile/`](mobile/) | Customer + rider mobile app | Expo SDK 58 · Expo Router · NativeWind · Redux Toolkit · TanStack Query |
| [`dashboard/`](dashboard/) | Admin web dashboard (frontend only, sample data) | Vite · React 19 · Tailwind CSS v4 · React Router · TanStack Query · Recharts · Leaflet |

Each project is independent — install and run it from its own folder.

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

Sign in with any email and password (there is no backend yet — data is generated in the browser).
See [`dashboard/README.md`](dashboard/README.md).
