# APEX AORA — Delivery App

React Native (Expo) delivery app (originally designed in Figma as RUSH, rebranded to APEX AORA).

**Stack:** Expo SDK 58 · Expo Router · NativeWind (Tailwind) · Redux Toolkit · TanStack Query · TypeScript

## Run

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go.

## Structure

- `src/app/` — screens (Expo Router: every file is a route)
- `src/components/ui/` — shared UI components
- `src/store/` — Redux Toolkit (auth, delivery draft, settings)
- `src/api/` — TanStack Query hooks + mock backend (`mock.ts`) until the real API is ready
- `assets/images/` — illustrations from the design
- `design/` — design screenshots used as reference

In development, the grid button on Home opens a list of every screen.

## No backend yet

Everything runs on the fake API in `src/api/mock.ts` and `src/api/driver.ts`, which saves its data on the phone. When the real API exists, replace the mock function bodies; the screens and hooks stay the same. Until then:

- **Payments:** card payments use a demo saved card ("Visa •••• 4242") with no payment gateway. The gateway plugs into `src/components/delivery/PaymentMethodPicker.tsx`.
- **Notifications:** these are local notifications shown by the app itself. `registerForPushToken()` in `src/lib/notifications.ts` is a stub for server push. `expo-notifications` is a native module, so a development build has to be rebuilt after updating.
- **Simulated operations:** these stand in for a person or a server until the backend exists:
  - rider documents are approved automatically about 30 s after they're sent (`src/api/driver.ts`);
  - support replies are automatic;
  - the rider's position is estimated along the route whenever no real GPS position is available.
- **Promo codes:** they mirror the dashboard's promotions (`src/lib/promotions.ts`).
- **TRN:** the TRN for receipts is empty in `src/lib/pricing.ts` until the company is VAT-registered.
- `design/original-illustrations/` — the green (pre-rebrand) illustrations
- `design/logo-original.png` — the APEX AORA logo as supplied
