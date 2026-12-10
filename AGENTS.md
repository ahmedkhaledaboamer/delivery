This repository holds two independent projects:

- `mobile/` — the Expo / React Native app. **Read and follow `mobile/AGENTS.md`** before touching anything there (Expo APIs change every SDK; always check the versioned docs). Run its commands from inside `mobile/`.
- `dashboard/` — the admin web dashboard (Vite + React, frontend only). **Read and follow `dashboard/AGENTS.md`**. Run its commands from inside `dashboard/`.

There is no shared workspace: each folder has its own `package.json`, `node_modules` and lockfile. Install packages in the folder that needs them (`npx expo install` in `mobile/`, `npm install` in `dashboard/`).

The dashboard mirrors the mobile app's domain model (orders, services, statuses, pricing in AED). When you change a shared concept (e.g. a new order status or pricing rule) in one project, check whether the other needs the same change.
