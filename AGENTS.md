This repository holds three independent projects:

- `mobile/` — the Expo / React Native app. **Read and follow `mobile/AGENTS.md`** before touching anything there (Expo APIs change every SDK; always check the versioned docs). Run its commands from inside `mobile/`.
- `dashboard/` — the admin web dashboard (Vite + React, frontend only). **Read and follow `dashboard/AGENTS.md`**. Run its commands from inside `dashboard/`.
- `website/` — the public marketing site (Next.js 16, English + Arabic). **Read and follow `website/AGENTS.md`** (this Next.js version differs from older ones; read its bundled docs). Run its commands from inside `website/`.

There is no shared workspace: each folder has its own `package.json`, `node_modules` and lockfile. Install packages in the folder that needs them (`npx expo install` in `mobile/`, `npm install` in `dashboard/` and `website/`).

The dashboard mirrors the mobile app's domain model (orders, services, statuses, pricing in AED), and the website's live quote uses the app's pricing rules (`website/src/lib/pricing.ts`). When you change a shared concept (e.g. a new order status or pricing rule) in one project, check whether the others need the same change.

## Shared rules copied between projects

There is no backend yet: each project runs on its own fake data, so these rules are copied in code. Change every copy together:

- **Pricing**: base AED 15 (motorcycle) / 25 (car), AED 3 / 4 per km, express ×1.5, personal shopping +AED 20.
  - The delivery fee is never below AED 15.
  - Cancelling costs AED 5, but only after a rider is assigned; before that it is free.
  - Prices already include 5% VAT, so the VAT is shown inside the total (total × 5/105) and never added on top.
  - Copies: `mobile/src/lib/pricing.ts`, `website/src/lib/pricing.ts`, and the dashboard's pricing settings seed in `dashboard/src/api/seed.ts`.
- **Promo codes**: the dashboard owns them (`dashboard/src/api/seed.ts` → `promotions`). The app mirrors the codes and rules in `mobile/src/lib/promotions.ts`.
- **Loyalty points**: 50 points = AED 1 off, and customers earn 1 point per AED on delivered orders (`mobile/src/lib/pricing.ts`).
- **Legal pages**: the privacy policy and terms live on the website at `/en|ar/privacy` and `/en|ar/terms`, which are also the URLs for the app store listings. The app's own privacy/terms screens should say the same thing.
