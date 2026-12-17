/**
 * In-memory fake backend so every screen works before a real API exists.
 * Each function mimics a network call. Replace the bodies with `api.get/post(...)`
 * from ./client when the backend is ready — the hooks in ./hooks stay the same.
 * Everything a real server would decide (discounts, refunds, points, statuses) is decided HERE,
 * never in the screens, so swapping to the API doesn't change their behaviour.
 */
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AddAddressInput,
  CreateOrderInput,
  CreateTicketInput,
  DriverDocuments,
  Loyalty,
  LoyaltyTier,
  Notification,
  Order,
  OrderStop,
  Profile,
  Ticket,
  Wallet,
} from "./types";
import type { Speed, Vehicle } from "@/store/slices/deliverySlice";
import { CANCELLATION_FEE, pointsDiscount, quoteRoute } from "@/lib/pricing";
import { evaluatePromo, PromoError, type PromoContext } from "@/lib/promotions";

// Every call waits for the saved copy of the fake database to load first (see hydrate at the bottom).
let ready: Promise<void> = Promise.resolve();
const delay = async (ms = 500) => {
  await ready;
  await new Promise((r) => setTimeout(r, ms));
};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const daysAgo = (d: number, hour = 10) => {
  const t = new Date(Date.now() - d * 86_400_000);
  t.setHours(hour, 0, 0, 0);
  return t.toISOString();
};
const hhmmOf = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const timeline = (confirmed: string | null, assigned: string | null, picked: string | null, delivered: string | null) => [
  { label: "Order confirmed", time: confirmed },
  { label: "Rider assigned", time: assigned },
  { label: "Picked up", time: picked },
  { label: "Delivered", time: delivered },
];

// ---------------------------------------------------------------------------
// Seed data — Dubai addresses, UAE numbers, fees from the real pricing rules (src/lib/pricing.ts).
// ---------------------------------------------------------------------------

const PLACES = {
  marinaWalk: { address: "Marina Walk, Dubai Marina, Dubai", latitude: 25.0805, longitude: 55.1403 },
  marinaPlaza: { address: "Marina Plaza, Dubai Marina, Dubai", latitude: 25.0921, longitude: 55.1561 },
  boulevard: { address: "Boulevard Point, Downtown Dubai", latitude: 25.1972, longitude: 55.2744 },
  bayAvenue: { address: "Bay Avenue, Business Bay, Dubai", latitude: 25.1857, longitude: 55.2665 },
  barsha: { address: "Al Barsha 1, near Mall of the Emirates, Dubai", latitude: 25.1181, longitude: 55.2006 },
  jumeirah: { address: "Jumeirah Beach Road, Jumeirah 1, Dubai", latitude: 25.2295, longitude: 55.2589 },
};

const SEED_RIDER = {
  name: "Ahmed Mohamed",
  initials: "AM",
  rating: 4.9,
  vehicle: "Motorcycle",
  plate: "Dubai P 48213",
  phone: "+971 52 418 7730",
};

function seedOrder(o: {
  id: string;
  status: Order["status"];
  createdAt: string;
  pickup: OrderStop;
  dropoff: OrderStop;
  vehicle: Vehicle;
  speed: Speed;
  contents: string;
  tip?: number;
  paymentMethod: Order["paymentMethod"];
  extra?: Partial<Order>;
}): Order {
  const q = quoteRoute(o.pickup, o.dropoff, o.vehicle, o.speed);
  const tip = o.tip ?? 0;
  return {
    id: o.id,
    code: `#APX-${o.id}`,
    flow: "send",
    status: o.status,
    createdAt: o.createdAt,
    pickup: o.pickup,
    dropoffs: [o.dropoff],
    packageSize: "Small box",
    contents: o.contents,
    vehicle: o.vehicle,
    speed: o.speed,
    distanceKm: q.distanceKm,
    etaMinutes: q.etaMinutes,
    fee: q.fee,
    tip,
    discount: 0,
    total: q.fee + tip,
    paymentMethod: o.paymentMethod,
    transactionId: `TXN${o.id}7`,
    paidAt: o.createdAt,
    timeline: timeline(hhmmOf(o.createdAt), null, null, null),
    ...o.extra,
  };
}

type Db = {
  orders: Order[];
  profile: Profile;
  notifications: Notification[];
  wallet: Wallet;
  loyalty: Loyalty;
  tickets: Ticket[];
  /** Driver documents, keyed by phone digits. Drivers without a record signed up before documents existed. */
  driverDocs: Record<string, DriverDocuments>;
};

function seedDb(): Db {
  const tomorrow10 = new Date(Date.now() + 86_400_000);
  tomorrow10.setHours(10, 0, 0, 0);
  const createdActive = minutesAgo(20);
  const createdDelivered = daysAgo(1, 9);

  const active = seedOrder({
    id: "10428",
    status: "rider-assigned",
    createdAt: createdActive,
    pickup: { ...PLACES.marinaWalk, contactName: "Sara Al Mansoori", contactPhone: "+971 50 123 4567" },
    dropoff: {
      ...PLACES.marinaPlaza,
      contactName: "Layla Haddad",
      contactPhone: "+971 55 765 4321",
      notes: "Call on arrival. Hand over at reception.",
    },
    vehicle: "motorcycle",
    speed: "standard",
    contents: "Books",
    paymentMethod: "card",
    extra: {
      rider: SEED_RIDER,
      acceptedAt: minutesAgo(18),
      timeline: timeline(hhmmOf(createdActive), hhmmOf(minutesAgo(18)), null, null),
    },
  });

  const scheduled = seedOrder({
    id: "10431",
    status: "scheduled",
    createdAt: minutesAgo(60),
    pickup: { ...PLACES.boulevard, contactName: "Sara Al Mansoori", contactPhone: "+971 50 123 4567" },
    dropoff: { ...PLACES.bayAvenue, contactName: "Omar Khalil", contactPhone: "+971 56 210 9988" },
    vehicle: "motorcycle",
    speed: "standard",
    contents: "Documents",
    paymentMethod: "cash",
    extra: { scheduledFor: tomorrow10.toISOString() },
  });

  const delivered = seedOrder({
    id: "10390",
    status: "delivered",
    createdAt: createdDelivered,
    pickup: { ...PLACES.barsha, contactName: "Sara Al Mansoori", contactPhone: "+971 50 123 4567" },
    dropoff: { ...PLACES.jumeirah, contactName: "Hessa Al Falasi", contactPhone: "+971 50 987 6543", notes: "Leave at reception." },
    vehicle: "motorcycle",
    speed: "standard",
    contents: "Gift box",
    tip: 10,
    paymentMethod: "card",
  });
  const d0 = new Date(createdDelivered).getTime();
  const at = (min: number) => new Date(d0 + min * 60_000).toISOString();
  Object.assign(delivered, {
    rider: SEED_RIDER,
    acceptedAt: at(2),
    pickedUpAt: at(17),
    deliveredAt: at(44),
    rating: 5,
    ratingComment: "Fast and careful. Thank you!",
    timeline: timeline(hhmmOf(at(0)), hhmmOf(at(2)), hhmmOf(at(17)), hhmmOf(at(44))),
  });

  return {
    orders: [active, scheduled, delivered],
    profile: {
      id: "u1",
      name: "Sara Al Mansoori",
      email: "sara.almansoori@example.com",
      phone: "+971 50 123 4567",
      country: "Dubai, UAE",
      addresses: [
        { id: "a1", label: "Home", address: "Villa 14, Street 2B, Al Barsha 2, Dubai", icon: "home", latitude: 25.1062, longitude: 55.2011 },
        { id: "a2", label: "Work", address: "Gate Avenue, DIFC, Dubai", icon: "work", latitude: 25.2125, longitude: 55.2817 },
      ],
      // Demo saved card. Only brand + last 4 digits are ever kept on the phone.
      cards: [{ id: "card1", brand: "visa", last4: "4242", expiry: "08/29" }],
    },
    notifications: [
      {
        id: "n1",
        title: "Ahmed is heading to you",
        body: "#APX-10428 · Your rider is assigned. Pickup in 10–15 min.",
        createdAt: minutesAgo(18),
        read: false,
        kind: "rider",
        orderId: "10428",
        meta: { code: "#APX-10428", name: "Ahmed" },
      },
      {
        id: "n2",
        title: "Your delivery is confirmed",
        body: "#APX-10428 · We're finding a nearby rider.",
        createdAt: minutesAgo(20),
        read: false,
        kind: "confirmed",
        orderId: "10428",
        meta: { code: "#APX-10428" },
      },
      {
        id: "n3",
        title: "Support replied to your ticket",
        body: "#TCK-2041 · Noura from APEX AORA Support sent you a message.",
        createdAt: minutesAgo(60 * 3),
        read: true,
        kind: "ticket",
        ticketId: "t1",
        meta: { code: "#TCK-2041", name: "Noura" },
      },
      {
        id: "n4",
        title: "Delivered, safe and sound",
        body: "#APX-10390 was handed over to Hessa Al Falasi.",
        createdAt: at(44),
        read: true,
        kind: "delivered",
        orderId: "10390",
        meta: { code: "#APX-10390", name: "Hessa Al Falasi" },
      },
      {
        id: "n5",
        title: "Welcome to APEX AORA",
        body: "Your account is ready. Save an address for faster booking.",
        createdAt: daysAgo(20),
        read: true,
        kind: "welcome",
      },
    ],
    wallet: {
      balance: 136,
      transactions: [
        { id: "w1", kind: "refund", date: daysAgo(3, 16), amount: 18, orderCode: "#APX-10311" },
        { id: "w2", kind: "topup", date: daysAgo(5, 11), amount: 100 },
        { id: "w3", kind: "payment", date: daysAgo(6, 13), amount: -32, orderCode: "#APX-10302" },
        { id: "w4", kind: "topup", date: daysAgo(12, 18), amount: 50 },
      ],
    },
    loyalty: {
      points: 1765,
      tier: "Gold Member",
      tierKey: "gold",
      nextTier: "Platinum",
      tierProgress: 1765 / 2000,
      tierTarget: 2000,
      rewards: [
        { id: "r1", title: "AED 10 Off", subtitle: "For orders above AED 50", points: 500 },
        { id: "r2", title: "Free Delivery", subtitle: "On your next order", points: 800 },
      ],
      history: [
        { id: "h1", kind: "earned", date: at(44), points: delivered.total, orderCode: "#APX-10390" },
        { id: "h2", kind: "reward", date: daysAgo(8), points: -500, title: "AED 10 Off" },
        { id: "h3", kind: "earned", date: daysAgo(6, 14), points: 32, orderCode: "#APX-10302" },
      ],
    },
    tickets: [
      {
        id: "t1",
        code: "#TCK-2041",
        title: "Order Issue",
        orderCode: "#APX-10390",
        createdAt: minutesAgo(60 * 5),
        updatedAt: minutesAgo(60 * 3),
        status: "in-progress",
        category: "order",
        messages: [
          {
            id: "m1",
            from: "customer",
            author: "Sara Al Mansoori",
            body: "The receiver says one corner of the gift box was crushed. Can you check what happened?",
            at: minutesAgo(60 * 5),
          },
          {
            id: "m2",
            from: "agent",
            author: "Noura · APEX AORA Support",
            body: "Sorry about that, Sara. I've asked the rider for the pickup photo and will update you within 24 hours.",
            at: minutesAgo(60 * 3),
          },
        ],
      },
      {
        id: "t2",
        code: "#TCK-2017",
        title: "Payment & Refund",
        orderCode: "#APX-10311",
        createdAt: daysAgo(4, 15),
        updatedAt: daysAgo(3, 16),
        status: "resolved",
        category: "payment",
        messages: [
          { id: "m1", from: "customer", author: "Sara Al Mansoori", body: "I cancelled #APX-10311 but I haven't seen the refund yet.", at: daysAgo(4, 15) },
          {
            id: "m2",
            from: "agent",
            author: "Daniel · APEX AORA Support",
            body: "The AED 18 refund is now in your APEX AORA wallet. Thanks for your patience!",
            at: daysAgo(3, 16),
          },
        ],
      },
      {
        id: "t3",
        code: "#TCK-1988",
        title: "Account Issue",
        createdAt: daysAgo(15, 18),
        updatedAt: daysAgo(14, 10),
        status: "closed",
        category: "account",
        messages: [
          { id: "m1", from: "customer", author: "Sara Al Mansoori", body: "I'd like to change the email on my account.", at: daysAgo(15, 18) },
          { id: "m2", from: "agent", author: "Noura · APEX AORA Support", body: "Done — your new email is saved. Closing this ticket.", at: daysAgo(14, 10) },
        ],
      },
    ],
    driverDocs: {},
  };
}

const db: Db = seedDb();

let nextOrderId = 10500;
let nextTicketNo = 2050;

// ---------------------------------------------------------------------------
// Helpers shared by the endpoints (the "server" logic).
// ---------------------------------------------------------------------------

/** Scheduled orders become open requests 30 minutes before their slot. */
const RELEASE_BEFORE_MS = 30 * 60_000;
export function releaseDueScheduled() {
  const now = Date.now();
  let changed = false;
  for (const o of db.orders) {
    if (o.status === "scheduled" && o.scheduledFor && new Date(o.scheduledFor).getTime() - now <= RELEASE_BEFORE_MS) {
      o.status = "finding-rider";
      changed = true;
    }
  }
  if (changed) void save();
}

const tierOf = (l: Loyalty): LoyaltyTier => l.tierKey ?? "silver";

function promoContext(input: { deliveryFee: number; subtotal: number; speed: Speed | null; account: "customer" | "store"; when?: string }): PromoContext {
  return {
    deliveryFee: input.deliveryFee,
    subtotal: input.subtotal,
    speed: input.speed,
    isFirstOrder: !db.orders.some((o) => o.status !== "cancelled" && o.flow !== "store"),
    tier: tierOf(db.loyalty),
    account: input.account,
    when: input.when ? new Date(input.when) : new Date(),
  };
}

const txnId = () => `TXN${Math.floor(100000 + Math.random() * 899999)}`;

function pushNotification(n: Omit<Notification, "id" | "createdAt" | "read">) {
  db.notifications.unshift({ ...n, id: `n${Date.now()}${Math.floor(Math.random() * 1000)}`, createdAt: new Date().toISOString(), read: false });
}

/** Fake support agent: answers a ticket a few seconds after the customer writes. */
function scheduleAgentAck(ticketId: string) {
  setTimeout(() => {
    const ticket = db.tickets.find((t) => t.id === ticketId);
    if (!ticket || ticket.status === "closed") return;
    const at = new Date().toISOString();
    ticket.messages.push({
      id: `m${Date.now()}`,
      from: "agent",
      author: "APEX AORA Support",
      body: "Thanks, we've received your message. A support agent is looking into it and will reply here shortly.",
      at,
    });
    ticket.updatedAt = at;
    ticket.status = "in-progress";
    pushNotification({
      title: "Support replied to your ticket",
      body: `${ticket.code} · APEX AORA Support sent you a message.`,
      kind: "ticket",
      ticketId: ticket.id,
      meta: { code: ticket.code, name: "APEX AORA Support" },
    });
    void save();
  }, 4000);
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export type ValidatePromoInput = {
  code: string;
  deliveryFee: number;
  subtotal: number;
  speed: Speed | null;
  account: "customer" | "store";
  /** Scheduled delivery time (ISO), if any. */
  when?: string;
};

export const mockApi = {
  // ---- auth ----
  async sendOtp(phone: string) {
    await delay();
    return { phone, expiresInSeconds: 300 };
  },
  async verifyOtp(_phone: string, code: string) {
    await delay();
    if (code.length !== 6) throw new Error("Enter the 6-digit code");
    return { token: "mock-token", profile: clone(db.profile) };
  },
  /**
   * Deletes the account and everything stored for it (orders, addresses, wallet, tickets…).
   * The fake server then starts again from the demo data, like a fresh install.
   */
  async deleteAccount() {
    await delay(800);
    Object.assign(db, seedDb());
    nextOrderId = 10500;
    nextTicketNo = 2050;
    await AsyncStorage.removeItem(DB_KEY);
    return true;
  },

  // ---- orders ----
  async getOrders() {
    await delay();
    releaseDueScheduled();
    return clone(db.orders);
  },
  async getOrder(id: string) {
    await delay(300);
    releaseDueScheduled();
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new Error("Order not found");
    return clone(order);
  },
  /** Checks a promo code for the current basket. Throws PromoError with the reason when it can't be used. */
  async validatePromo(input: ValidatePromoInput) {
    await delay(400);
    const result = evaluatePromo(input.code, promoContext({ ...input }));
    if (!result.ok) throw new PromoError(result.reason, result.minOrder);
    return { code: result.code, discount: result.discount };
  },
  async createOrder(input: CreateOrderInput) {
    await delay(800);
    const account = input.flow === "store" ? "store" : "customer";

    // Discounts are decided here (server side), from the same rules the review screen shows.
    let promoDiscount = 0;
    if (input.promoCode) {
      const result = evaluatePromo(
        input.promoCode,
        promoContext({ deliveryFee: input.deliveryFee, subtotal: input.fee, speed: input.speed, account, when: input.scheduledFor }),
      );
      if (!result.ok) throw new PromoError(result.reason, result.minOrder);
      promoDiscount = result.discount;
    }
    const points = input.usePoints ? pointsDiscount(db.loyalty.points, input.fee - promoDiscount) : { amount: 0, points: 0 };
    const discount = promoDiscount + points.amount;
    const total = Math.max(0, input.fee - discount) + input.tip;

    if (input.paymentMethod === "wallet" && db.wallet.balance < total) throw new Error("insufficient-wallet");

    const id = String(nextOrderId++);
    const t = new Date();
    const order: Order = {
      id,
      code: `#APX-${id}`,
      flow: input.flow,
      status: input.scheduledFor ? "scheduled" : "finding-rider",
      createdAt: t.toISOString(),
      scheduledFor: input.scheduledFor,
      pickup: input.pickup,
      dropoffs: input.dropoffs,
      packageSize: "Small box",
      contents: input.contents,
      vehicle: input.vehicle,
      speed: input.speed ?? undefined,
      distanceKm: input.distanceKm ?? 4.2,
      etaMinutes: input.etaMinutes ?? [25, 35],
      fee: input.fee,
      tip: input.tip,
      discount,
      total,
      paymentMethod: input.paymentMethod,
      // TODO(payments): card orders get the gateway's transaction id once the payment gateway is connected.
      transactionId: txnId(),
      paidAt: t.toISOString(),
      promoCode: promoDiscount > 0 && input.promoCode ? input.promoCode.trim().toUpperCase() : undefined,
      pointsRedeemed: points.points || undefined,
      timeline: timeline(hhmmOf(t.toISOString()), null, null, null),
    };
    db.orders.unshift(order);

    if (input.paymentMethod === "wallet" && total > 0) {
      db.wallet.balance -= total;
      db.wallet.transactions.unshift({ id: `w${Date.now()}`, kind: "payment", date: t.toISOString(), amount: -total, orderCode: order.code });
    }
    if (points.points > 0) {
      db.loyalty.points -= points.points;
      db.loyalty.history.unshift({ id: `h${Date.now()}`, kind: "used", date: t.toISOString(), points: -points.points, orderCode: order.code });
    }
    pushNotification({
      title: "Your delivery is confirmed",
      body: `${order.code} · ${order.scheduledFor ? "Scheduled." : "We're finding a nearby rider."}`,
      kind: "confirmed",
      orderId: id,
      meta: { code: order.code },
    });
    return clone(order);
  },
  /**
   * Free while we're still finding a rider (or the order is scheduled); AED 5 once a rider is assigned;
   * not possible after pickup. Card/wallet payments are refunded minus the fee; for cash orders the fee
   * is charged to the wallet.
   */
  async cancelOrder(id: string, reason: string) {
    await delay();
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new Error("Order not found");
    if (order.status === "picked-up" || order.status === "delivered" || order.status === "cancelled") {
      throw new Error("This delivery can no longer be cancelled.");
    }
    const fee = order.status === "rider-assigned" ? CANCELLATION_FEE : 0;
    const now = new Date().toISOString();
    order.status = "cancelled";
    order.cancelReason = reason;
    order.cancellationFee = fee || undefined;

    if (order.paymentMethod === "cash") {
      if (fee > 0) {
        db.wallet.balance -= fee;
        db.wallet.transactions.unshift({ id: `w${Date.now()}`, kind: "cancellation-fee", date: now, amount: -fee, orderCode: order.code });
      }
    } else {
      const refund = Math.max(0, order.total - fee);
      order.refundAmount = refund;
      if (order.paymentMethod === "wallet" && refund > 0) {
        db.wallet.balance += refund;
        db.wallet.transactions.unshift({ id: `w${Date.now()}`, kind: "refund", date: now, amount: refund, orderCode: order.code });
      }
      // TODO(payments): card refunds go back through the payment gateway.
    }
    if (order.pointsRedeemed) {
      db.loyalty.points += order.pointsRedeemed;
      db.loyalty.history.unshift({ id: `h${Date.now()}`, kind: "returned", date: now, points: order.pointsRedeemed, orderCode: order.code });
    }
    return clone(order);
  },
  async rateOrder(id: string, rating: number, comment: string) {
    await delay();
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new Error("Order not found");
    order.rating = rating;
    order.ratingComment = comment;
    return clone(order);
  },

  // ---- profile ----
  async getProfile() {
    await delay(300);
    return clone(db.profile);
  },
  async updateProfile(patch: Partial<Pick<Profile, "name" | "email" | "phone" | "avatar">>) {
    await delay();
    Object.assign(db.profile, patch);
    return clone(db.profile);
  },
  async addAddress(input: AddAddressInput) {
    await delay(400);
    db.profile.addresses.push({ ...input, id: `a${Date.now()}` });
    return clone(db.profile);
  },
  async removeAddress(id: string) {
    await delay(300);
    db.profile.addresses = db.profile.addresses.filter((a) => a.id !== id);
    return clone(db.profile);
  },

  // ---- notifications ----
  async getNotifications() {
    await delay(300);
    return clone(db.notifications);
  },
  async markNotificationRead(id: string) {
    await delay(150);
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.read = true;
    return true;
  },
  async markAllNotificationsRead() {
    await delay(200);
    db.notifications.forEach((n) => (n.read = true));
    return true;
  },

  // ---- wallet / loyalty ----
  async getWallet() {
    await delay(300);
    return clone(db.wallet);
  },
  async getLoyalty() {
    await delay(300);
    return clone(db.loyalty);
  },
  async redeemReward(rewardId: string) {
    await delay();
    const reward = db.loyalty.rewards.find((r) => r.id === rewardId);
    if (!reward) throw new Error("Reward not found");
    if (db.loyalty.points < reward.points) throw new Error("Not enough points");
    db.loyalty.points -= reward.points;
    db.loyalty.history.unshift({ id: `h${Date.now()}`, kind: "reward", date: new Date().toISOString(), points: -reward.points, title: reward.title });
    return clone(db.loyalty);
  },

  // ---- support ----
  async getTickets() {
    await delay(300);
    return clone([...db.tickets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  },
  async getTicket(id: string) {
    await delay(250);
    const ticket = db.tickets.find((t) => t.id === id);
    if (!ticket) throw new Error("Ticket not found");
    return clone(ticket);
  },
  async createTicket(input: CreateTicketInput) {
    await delay(700);
    const at = new Date().toISOString();
    const category: Ticket["category"] =
      input.issueType === "Payment & Refund"
        ? "payment"
        : input.issueType === "App & Technical"
          ? "technical"
          : input.relatedTo === "order"
            ? "order"
            : "account";
    const orderCode = input.orderNumber ? `#${input.orderNumber.replace(/^#/, "").toUpperCase()}` : undefined;
    const ticket: Ticket = {
      id: `t${Date.now()}`,
      code: `#TCK-${nextTicketNo++}`,
      title: input.issueType,
      orderCode,
      createdAt: at,
      updatedAt: at,
      status: "in-progress",
      category,
      // TODO: upload the attachments themselves once the support API accepts files.
      messages: [{ id: `m${Date.now()}`, from: "customer", author: db.profile.name, body: input.description, at }],
    };
    db.tickets.unshift(ticket);
    scheduleAgentAck(ticket.id);
    return clone(ticket);
  },
  async replyToTicket(id: string, body: string) {
    await delay(400);
    const ticket = db.tickets.find((t) => t.id === id);
    if (!ticket) throw new Error("Ticket not found");
    const at = new Date().toISOString();
    ticket.messages.push({ id: `m${Date.now()}`, from: "customer", author: db.profile.name, body: body.trim(), at });
    ticket.updatedAt = at;
    if (ticket.status === "resolved") ticket.status = "in-progress";
    scheduleAgentAck(ticket.id);
    return clone(ticket);
  },
};

// ---------------------------------------------------------------------------
// Persistence: the fake database is saved on the phone so orders, tickets, profile
// changes and driver jobs survive closing the app. Remove when the real API is used.
// ---------------------------------------------------------------------------
const DB_KEY = "apex-aora-mock-db-v3"; // bump when the seed data changes

/**
 * Saves are batched: changes made within SAVE_DELAY_MS are written once (serialising the whole fake
 * database on every call, e.g. a rider position every few seconds, would block the JS thread).
 * A pending save is written immediately when the app goes to the background.
 */
const SAVE_DELAY_MS = 300;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSave: Promise<void> | null = null;
let resolveSave: (() => void) | null = null;

async function writeNow() {
  const done = resolveSave;
  saveTimer = null;
  pendingSave = null;
  resolveSave = null;
  try {
    await AsyncStorage.setItem(DB_KEY, JSON.stringify({ db, nextOrderId, nextTicketNo }));
  } catch {
    // storage full / unavailable — the app keeps working in memory
  }
  done?.();
}

function save(): Promise<void> {
  if (!pendingSave) {
    pendingSave = new Promise<void>((resolve) => {
      resolveSave = resolve;
    });
    saveTimer = setTimeout(() => void writeNow(), SAVE_DELAY_MS);
  }
  return pendingSave;
}

AppState.addEventListener("change", (state) => {
  if (state !== "active" && saveTimer) {
    clearTimeout(saveTimer);
    void writeNow();
  }
});

ready = (async () => {
  try {
    const raw = await AsyncStorage.getItem(DB_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as { db: Db; nextOrderId: number; nextTicketNo?: number };
      Object.assign(db, saved.db);
      db.driverDocs ??= {};
      nextOrderId = saved.nextOrderId;
      nextTicketNo = saved.nextTicketNo ?? nextTicketNo;
    }
  } catch {
    // corrupted copy — start from the seed data
  }
})();

/**
 * For other fake-API modules (e.g. src/api/driver.ts): direct access to the in-memory tables,
 * a wait-until-loaded helper, save-to-phone and the notification helper. Not for screens.
 */
export const mockDb = db;
export const mockReady = () => ready;
export const saveMockDb = save;
export const mockPushNotification = pushNotification;

/** Clears saved fake data (used by "Reset demo data" in dev). */
export async function resetMockDb() {
  await AsyncStorage.removeItem(DB_KEY);
}

// Wrap every mutating call (anything not starting with "get") so it saves afterwards.
for (const key of Object.keys(mockApi) as (keyof typeof mockApi)[]) {
  if (key.startsWith("get")) continue;
  const original = mockApi[key] as (...args: unknown[]) => Promise<unknown>;
  (mockApi as Record<string, unknown>)[key] = async (...args: unknown[]) => {
    const result = await original(...args);
    await save();
    return result;
  };
}
