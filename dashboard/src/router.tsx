import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { AppShell } from "@/components/layout/AppShell";
import { RequireCapability } from "@/components/layout/RequireCapability";
import type { Capability } from "@/lib/permissions";
import { pageChunks } from "@/pages/chunks";
import { RouteError, RouteFallback } from "@/pages/RouteStates";
import { loadSampleData } from "@/api/mock";
import { hasSavedSession } from "@/lib/session";
import type { RouteHandle } from "@/lib/useDocumentTitle";

type Load = () => Promise<{ default: ComponentType }>;

/** Tab title of a route (set by useDocumentTitle in AppShell / LoginPage). */
const title = (titleKey: string): RouteHandle => ({ titleKey });

/** Each page is its own chunk, loaded on first visit. */
const page = (load: Load) => async () => ({ Component: (await load()).default });

/** Same, but only for roles with `cap` (others get a friendly "no access" state). */
const guarded = (cap: Capability, load: Load) => async () => {
  const Page = (await load()).default;
  return {
    Component: function Guarded() {
      return (
        <RequireCapability cap={cap}>
          <Page />
        </RequireCapability>
      );
    },
  };
};

export const router = createBrowserRouter([
  { path: "/login", handle: title("auth.signIn"), lazy: page(() => import("@/pages/LoginPage")), HydrateFallback: RouteFallback },
  {
    path: "/",
    Component: AppShell,
    // Start generating the sample data while the page's chunk downloads (doesn't block the render).
    loader: () => {
      if (hasSavedSession()) void loadSampleData();
      return null;
    },
    ErrorBoundary: RouteError,
    HydrateFallback: RouteFallback,
    children: [
      { index: true, handle: title("nav.overview"), lazy: guarded("overview.view", pageChunks["/"]) },
      { path: "orders", handle: title("nav.orders"), lazy: guarded("orders.view", pageChunks["/orders"]) },
      { path: "orders/:id", handle: title("nav.orders"), lazy: guarded("orders.view", () => import("@/pages/orders/OrderDetailsPage")) },
      { path: "live", handle: title("nav.liveMap"), lazy: guarded("live.view", pageChunks["/live"]) },
      { path: "riders", handle: title("nav.riders"), lazy: guarded("riders.view", pageChunks["/riders"]) },
      { path: "riders/:id", handle: title("nav.riders"), lazy: guarded("riders.view", () => import("@/pages/riders/RiderDetailsPage")) },
      { path: "customers", handle: title("nav.customers"), lazy: guarded("customers.view", pageChunks["/customers"]) },
      { path: "stores", handle: title("nav.stores"), lazy: guarded("stores.view", pageChunks["/stores"]) },
      { path: "finance", handle: title("nav.finance"), lazy: guarded("finance.view", pageChunks["/finance"]) },
      { path: "support", handle: title("nav.support"), lazy: guarded("support.view", pageChunks["/support"]) },
      { path: "promotions", handle: title("nav.promotions"), lazy: guarded("promotions.view", pageChunks["/promotions"]) },
      { path: "broadcasts", handle: title("nav.broadcasts"), lazy: guarded("broadcasts.view", pageChunks["/broadcasts"]) },
      { path: "settings", handle: title("nav.settings"), lazy: page(pageChunks["/settings"]) },
      { path: "*", handle: title("common.notFoundTitle"), lazy: page(() => import("@/pages/NotFoundPage")) },
    ],
  },
]);
