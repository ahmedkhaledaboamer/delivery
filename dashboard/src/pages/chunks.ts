import type { ComponentType } from "react";

type Chunk = () => Promise<{ default: ComponentType }>;

/**
 * The sidebar's pages, by path. Each page is its own chunk: src/router.tsx loads it on navigation and
 * the sidebar starts the download on hover/focus (`preloadPage`), so the click usually finds it ready.
 */
export const pageChunks = {
  "/": () => import("./overview/OverviewPage"),
  "/orders": () => import("./orders/OrdersPage"),
  "/live": () => import("./live/LiveMapPage"),
  "/riders": () => import("./riders/RidersPage"),
  "/customers": () => import("./customers/CustomersPage"),
  "/stores": () => import("./stores/StoresPage"),
  "/support": () => import("./support/SupportPage"),
  "/finance": () => import("./finance/FinancePage"),
  "/promotions": () => import("./promotions/PromotionsPage"),
  "/broadcasts": () => import("./broadcasts/BroadcastsPage"),
  "/settings": () => import("./settings/SettingsPage"),
} satisfies Record<string, Chunk>;

/** Starts downloading a page's chunk (no-op for unknown paths; the import is cached, so repeats are free). */
export function preloadPage(path: string) {
  const chunk = (pageChunks as Record<string, Chunk | undefined>)[path];
  // Errors are ignored here: the navigation's own import reports them (route error state).
  chunk?.().catch(() => {});
}
