/**
 * Role permissions — the single source for what each team role can see and do in the console.
 * Screens hide navigation, guard routes and hide action buttons with `useCan()`.
 * The real backend must enforce the same matrix on every endpoint (the UI only mirrors it).
 * Keep the role descriptions in src/i18n/locales/settings.ts (role*Hint) in sync with this file.
 */
import { useCallback } from "react";
import type { AdminRole } from "@/api/types";
import { useSession } from "./session";

export type Capability =
  // pages (view)
  | "overview.view"
  | "orders.view"
  | "live.view"
  | "riders.view"
  | "customers.view"
  | "stores.view"
  | "support.view"
  | "finance.view"
  | "promotions.view"
  | "broadcasts.view"
  // actions
  | "orders.create"
  | "orders.dispatch" // assign / reassign riders, mark picked up / delivered
  | "orders.cancel"
  | "orders.refund"
  | "riders.manage" // suspend / reactivate
  | "riders.documents" // approve / reject documents
  | "customers.block"
  | "customers.credit"
  | "stores.manage"
  | "support.reply"
  | "finance.payouts"
  | "promotions.manage"
  | "broadcasts.send"
  // settings
  | "settings.company" // general, pricing, zones
  | "settings.team"
  | "settings.audit";

const ALL: Capability[] = [
  "overview.view",
  "orders.view",
  "live.view",
  "riders.view",
  "customers.view",
  "stores.view",
  "support.view",
  "finance.view",
  "promotions.view",
  "broadcasts.view",
  "orders.create",
  "orders.dispatch",
  "orders.cancel",
  "orders.refund",
  "riders.manage",
  "riders.documents",
  "customers.block",
  "customers.credit",
  "stores.manage",
  "support.reply",
  "finance.payouts",
  "promotions.manage",
  "broadcasts.send",
  "settings.company",
  "settings.team",
  "settings.audit",
];

/**
 * Owner: everything. Admin: everything except ownership (can't remove or replace the owner).
 * Dispatcher: orders end to end, live map, riders and their documents; customers and stores read-only.
 * Support: tickets, customers (block, wallet credit), orders and the live map read-only.
 * Finance: finance, payouts and refunds; orders, customers, riders and promotions read-only.
 */
export const PERMISSIONS: Record<AdminRole, ReadonlySet<Capability>> = {
  owner: new Set(ALL),
  admin: new Set(ALL),
  dispatcher: new Set<Capability>([
    "overview.view",
    "orders.view",
    "orders.create",
    "orders.dispatch",
    "orders.cancel",
    "live.view",
    "riders.view",
    "riders.manage",
    "riders.documents",
    "customers.view",
    "stores.view",
  ]),
  support: new Set<Capability>(["overview.view", "orders.view", "live.view", "support.view", "support.reply", "customers.view", "customers.block", "customers.credit"]),
  finance: new Set<Capability>(["overview.view", "orders.view", "orders.refund", "finance.view", "finance.payouts", "promotions.view", "customers.view", "riders.view"]),
};

export const can = (role: AdminRole | undefined, cap: Capability) => !!role && PERMISSIONS[role].has(cap);

/** `const can = useCan(); can("orders.refund")` — false when signed out. */
export function useCan() {
  const { user } = useSession();
  const role = user?.role;
  return useCallback((cap: Capability) => can(role, cap), [role]);
}
