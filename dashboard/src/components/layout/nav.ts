import { Bike, LayoutDashboard, LifeBuoy, MapPinned, Megaphone, Package, Settings, Store, TicketPercent, Users, Wallet, type LucideIcon } from "lucide-react";
import type { Capability } from "@/lib/permissions";

/** `cap`: the permission needed to see the page (see src/lib/permissions.ts). Settings is open to everyone (Appearance). */
export type NavItem = { to: string; labelKey: string; icon: LucideIcon; cap?: Capability; badge?: "activeOrders" | "openTickets"; end?: boolean };
export type NavSection = { titleKey: string; items: NavItem[] };

export const NAV: NavSection[] = [
  {
    titleKey: "nav.sectionMain",
    items: [
      { to: "/", labelKey: "nav.overview", icon: LayoutDashboard, cap: "overview.view", end: true },
      { to: "/orders", labelKey: "nav.orders", icon: Package, cap: "orders.view", badge: "activeOrders" },
      { to: "/live", labelKey: "nav.liveMap", icon: MapPinned, cap: "live.view" },
    ],
  },
  {
    titleKey: "nav.sectionOperations",
    items: [
      { to: "/riders", labelKey: "nav.riders", icon: Bike, cap: "riders.view" },
      { to: "/customers", labelKey: "nav.customers", icon: Users, cap: "customers.view" },
      { to: "/stores", labelKey: "nav.stores", icon: Store, cap: "stores.view" },
      { to: "/support", labelKey: "nav.support", icon: LifeBuoy, cap: "support.view", badge: "openTickets" },
    ],
  },
  {
    titleKey: "nav.sectionBusiness",
    items: [
      { to: "/finance", labelKey: "nav.finance", icon: Wallet, cap: "finance.view" },
      { to: "/promotions", labelKey: "nav.promotions", icon: TicketPercent, cap: "promotions.view" },
      { to: "/broadcasts", labelKey: "nav.broadcasts", icon: Megaphone, cap: "broadcasts.view" },
    ],
  },
  {
    titleKey: "nav.sectionSystem",
    items: [{ to: "/settings", labelKey: "nav.settings", icon: Settings }],
  },
];

export const ALL_NAV_ITEMS = NAV.flatMap((s) => s.items);
