/**
 * Deterministic sample data for the dashboard (frontend only — no backend yet).
 * A seeded random generator builds 60 days of Dubai delivery activity relative to "now",
 * so the numbers look alive on every load but are identical from one reload to the next.
 * Pricing follows the mobile app (mobile/src/lib/pricing.ts).
 *
 * Everything is built by generateSampleData() on the first API call (see loadSampleData() in ./mock): about
 * 3,000 orders. It hands the main thread back to the browser between slices of work, so the page keeps
 * painting and responding while the data is built.
 */
import type {
  AdminNotification,
  AuditEntry,
  Broadcast,
  Customer,
  LoyaltyTier,
  Order,
  OrderStatus,
  PackageSize,
  PaymentMethod,
  Payout,
  Promotion,
  Rider,
  RiderDocument,
  RiderDocumentType,
  ServiceType,
  Settings,
  Stop,
  Store,
  StoreCategory,
  TeamMember,
  Ticket,
  TicketCategory,
  TicketMessage,
  TicketPriority,
  TicketStatus,
  Transaction,
  Vehicle,
  Zone,
} from "./types";
import { DAY, HOUR, MIN, RIDER_SHARE } from "./constants";
import { haversineKm, ZONES } from "./zones";

/** Lets the browser paint and handle input before the next slice of generation. */
const yieldToMain = (): Promise<void> => {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return s?.yield ? s.yield() : new Promise((r) => setTimeout(r, 0));
};

export async function generateSampleData() {
  // ---------- random helpers ----------

  function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const SEED = 20261201;
  let rand = mulberry32(SEED);
  /**
   * Run `fn` with its own random stream keyed by `key`, so each record is generated the same way
   * no matter how many records came before it (today's order count grows during the day, which would
   * otherwise shift every value generated after it).
   */
  function withSeed<T>(key: number, fn: () => T): T {
    const prev = rand;
    rand = mulberry32((SEED ^ Math.imul(key + 1, 2654435761)) >>> 0);
    try {
      return fn();
    } finally {
      rand = prev;
    }
  }
  const hashKey = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 17);
  const float = (min: number, max: number) => min + rand() * (max - min);
  const int = (min: number, max: number) => Math.floor(float(min, max + 1));
  const chance = (p: number) => rand() < p;
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  // Totals of the long weight tables that are reused for every order (customers, riders, zones, hours).
  const weightTotals = new WeakMap<object, number>();
  function weighted<T>(entries: readonly (readonly [T, number])[]): T {
    let total = weightTotals.get(entries);
    if (total === undefined) {
      total = entries.reduce((s, [, w]) => s + w, 0);
      if (entries.length > 8) weightTotals.set(entries, total);
    }
    let r = rand() * total;
    for (let i = 0; i < entries.length; i++) {
      r -= entries[i][1];
      if (r <= 0) return entries[i][0];
    }
    return entries[entries.length - 1][0];
  }
  const round2 = (n: number) => Math.round(n * 100) / 100;
  /** Newest first, for ISO timestamps (same order as localeCompare for this fixed format, much faster). */
  const newestFirst = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);

  const NOW = Date.now();
  const pad2 = (n: number) => (n < 10 ? "0" : "") + n;
  /**
   * Same string as `new Date(ms).toISOString()` (years 1970–9999), without creating a Date: the seed formats
   * ~25k timestamps, and this is several times faster. Civil-from-days algorithm (H. Hinnant).
   */
  const iso = (time: number) => {
    const ms = Math.trunc(time); // Date drops fractions of a millisecond the same way
    const days = Math.floor(ms / DAY);
    const rem = ms - days * DAY;
    const z = days + 719468;
    const era = Math.floor(z / 146097);
    const doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
    const m = mp < 10 ? mp + 3 : mp - 9;
    const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
    const h = Math.floor(rem / HOUR);
    const mi = Math.floor((rem % HOUR) / MIN);
    const sec = Math.floor((rem % MIN) / 1000);
    const msec = rem % 1000;
    return `${y}-${pad2(m)}-${pad2(d)}T${pad2(h)}:${pad2(mi)}:${pad2(sec)}.${msec < 10 ? "00" : msec < 100 ? "0" : ""}${msec}Z`;
  };
  const startOfDay = (ms: number) => {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };

  // ---------- geography (zones themselves live in ./zones) ----------

  const ZONE_WEIGHT: Record<string, number> = {
    marina: 1.6, jlt: 1.2, palm: 0.7, barsha: 1.1, jvc: 1.0, quoz: 0.5, jumeirah: 0.9, downtown: 1.5,
    "business-bay": 1.4, difc: 0.8, karama: 1.0, "bur-dubai": 0.9, deira: 1.1, festival: 0.5, mirdif: 0.7, "silicon-oasis": 0.6,
  };
  const STREETS: Record<string, string[]> = {
    marina: ["Marina Walk", "Al Marsa St", "Al Sufouh Rd"],
    jlt: ["Cluster D", "Cluster X", "Cluster T"],
    palm: ["Shoreline Apartments", "Golden Mile", "Frond K"],
    barsha: ["Al Barsha 1", "Hessa St", "Umm Suqeim St"],
    jvc: ["District 12", "District 15", "Circle Mall Rd"],
    quoz: ["Al Quoz Industrial 3", "Al Khail Rd", "Alserkal Ave"],
    jumeirah: ["Jumeirah Beach Rd", "Al Wasl Rd", "Street 2A"],
    downtown: ["Mohammed Bin Rashid Blvd", "Burj Views", "The Residences"],
    "business-bay": ["Bay Avenue", "Marasi Dr", "Al Abraj St"],
    difc: ["Gate Avenue", "Index Tower", "Al Mustaqbal St"],
    karama: ["Kuwait Rd", "Street 10B", "Zabeel Rd"],
    "bur-dubai": ["Al Fahidi St", "Mankhool Rd", "Khalid Bin Al Waleed Rd"],
    deira: ["Al Rigga Rd", "Baniyas Rd", "Al Muraqqabat St"],
    festival: ["Festival Blvd", "Marsa Plaza", "Crescent Dr"],
    mirdif: ["Algeria St", "Tripoli St", "Uptown Mirdif"],
    "silicon-oasis": ["Dubai Digital Park", "Silicon Gates", "Cedre Villas"],
  };
  const ZONE_BY_ID = new Map(ZONES.map((z) => [z.id, z]));
  const zoneById = (id: string) => ZONE_BY_ID.get(id) ?? ZONES[0];

  const KM_PER_DEG_LAT = 111;
  const kmPerDegLng = (lat: number) => 111 * Math.cos((lat * Math.PI) / 180);
  function jitter(zone: Zone, km = 1.1) {
    return {
      lat: zone.lat + float(-km, km) / KM_PER_DEG_LAT,
      lng: zone.lng + float(-km, km) / kmPerDegLng(zone.lat),
    };
  }
  const ZONE_ENTRIES = Object.entries(ZONE_WEIGHT);
  const pickZone = () => zoneById(weighted(ZONE_ENTRIES));
  /** Drop-off weights per pickup zone (computed once per zone). */
  const nearbyWeights = new Map<string, readonly (readonly [string, number])[]>();
  /** Drop-offs are usually close to the pickup. */
  function nearbyZone(from: Zone) {
    let entries = nearbyWeights.get(from.id);
    if (!entries) {
      entries = ZONES.map((z) => [z.id, (ZONE_WEIGHT[z.id] ?? 1) / (1 + haversineKm(from, z) / 4)] as const);
      nearbyWeights.set(from.id, entries);
    }
    return zoneById(weighted(entries));
  }

  // ---------- people ----------

  const FIRST_M = ["Ahmed", "Mohamed", "Omar", "Khalid", "Youssef", "Hassan", "Saeed", "Rashid", "Hamdan", "Ali", "Imran", "Bilal", "Arjun", "Rahul", "Sanjay", "Faisal", "Tariq", "Jose", "Daniel", "James", "Karim", "Nabil", "Ravi", "Zain"];
  const FIRST_F = ["Fatima", "Mariam", "Aisha", "Layla", "Noura", "Salma", "Reem", "Priya", "Ayesha", "Sarah", "Emma", "Olivia", "Maria", "Angelica", "Hind", "Dana", "Yara", "Lina"];
  const LAST = ["Al Mansoori", "Al Hashimi", "Khan", "Sharma", "Perera", "Fernandes", "Haddad", "Nasser", "Rahman", "Smith", "Santos", "Al Falasi", "Al Nuaimi", "Ibrahim", "Saleh", "Qureshi", "Menon", "Al Marri", "Hussain", "Reyes", "Aziz", "Darwish"];
  const RIDER_FIRST = ["Ahmed", "Mohamed", "Imran", "Bilal", "Arjun", "Rahul", "Sanjay", "Faisal", "Tariq", "Ravi", "Zain", "Karim", "Nabil", "Usman", "Hamza", "Asif", "Vikram", "Joel", "Mark", "Anwar", "Sameer", "Waleed", "Adnan", "Kiran"];

  const initialsOf = (name: string) =>
    name
      .split(" ")
      .filter((p) => p && p !== "Al")
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase();
  const phone = () => `+971 5${pick(["0", "2", "4", "5", "6", "8"])} ${int(100, 999)} ${int(1000, 9999)}`;
  const emailOf = (name: string, domain?: string) =>
    `${name.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".")}@${domain ?? pick(["gmail.com", "outlook.com", "yahoo.com", "icloud.com"])}`;
  const personName = () => `${chance(0.6) ? pick(FIRST_M) : pick(FIRST_F)} ${pick(LAST)}`;

  // ---------- stores ----------

  const STORE_DEFS: [string, StoreCategory][] = [
    ["Saffron Kitchen", "restaurant"],
    ["Marina Grill House", "restaurant"],
    ["Olive & Thyme", "restaurant"],
    ["Bun & Patty", "restaurant"],
    ["Sushi Wave", "restaurant"],
    ["Cedar Bakery", "restaurant"],
    ["Chai & Karak Corner", "restaurant"],
    ["Fresh Basket Market", "grocery"],
    ["Green Leaf Grocery", "grocery"],
    ["Daily Fresh Mart", "grocery"],
    ["Oasis Organic", "grocery"],
    ["MediPoint Pharmacy", "pharmacy"],
    ["Wellness Pharmacy", "pharmacy"],
    ["CarePlus Chemist", "pharmacy"],
    ["Urban Threads", "retail"],
    ["Luna Boutique", "retail"],
    ["Sole Society", "retail"],
    ["Gadget Hub", "electronics"],
    ["Pixel Electronics", "electronics"],
    ["Volt Mobile Accessories", "electronics"],
    ["Petal & Stem", "flowers"],
    ["Desert Rose Florist", "flowers"],
    ["Bloom Box", "flowers"],
    ["Spice Route Deli", "restaurant"],
  ];

  const stores: Store[] = STORE_DEFS.map(([name, category], i) => {
    const zone = pickZone();
    const pos = jitter(zone, 0.8);
    const owner = personName();
    return {
      id: `s${i + 1}`,
      name,
      category,
      ownerName: owner,
      email: emailOf(name.replace("&", "and"), "store.apexaora.ae").replace(/\.+/g, "."),
      phone: `+971 4 ${int(200, 899)} ${int(1000, 9999)}`,
      zoneId: zone.id,
      address: `${pick(["Shop", "Unit", "G"])} ${int(1, 48)}, ${pick(STREETS[zone.id])}, ${zone.name.en}`,
      ...pos,
      ordersCount: 0,
      revenue: 0,
      rating: round2(float(4.1, 4.95)),
      commissionRate: pick([0.08, 0.1, 0.12]),
      status: i === 20 || i === 23 ? "pending" : i === 17 ? "suspended" : "active",
      joinedAt: iso(NOW - int(20, 420) * DAY),
    };
  });
  const activeStores = stores.filter((s) => s.status !== "pending");

  // ---------- riders ----------

  const riders: Rider[] = Array.from({ length: 48 }, (_, i) => {
    const name = `${RIDER_FIRST[i % RIDER_FIRST.length]} ${pick(LAST)}`;
    const vehicle: Vehicle = i % 5 === 0 ? "car" : "motorcycle";
    const zone = pickZone();
    const pos = jitter(zone);
    return {
      id: `r${i + 1}`,
      name,
      initials: initialsOf(name),
      phone: phone(),
      email: emailOf(name, "riders.apexaora.ae"),
      vehicle,
      plate: `DXB ${pick(["A", "B", "F", "K", "M", "R", "T", "Y"])} ${int(10000, 99999)}`,
      status: "offline",
      documents: i >= 45 ? "pending" : "approved",
      docs: [], // filled in below (own random stream, so the rest of the sample data doesn't shift)
      rating: 0,
      ratingCount: 0,
      deliveries: 0,
      acceptanceRate: round2(float(0.82, 0.99)),
      onTimeRate: round2(float(0.86, 0.99)),
      earningsToday: 0,
      earningsWeek: 0,
      earningsMonth: 0,
      walletBalance: 0,
      joinedAt: iso(NOW - int(14, 600) * DAY),
      zoneId: zone.id,
      ...pos,
      heading: int(0, 359),
      lastSeenAt: iso(NOW - int(1, 600) * MIN),
    };
  });
  const workingRiders = riders.filter((r) => r.documents === "approved");
  /** A few riders do most of the work (realistic long tail). */
  const riderWeights = workingRiders.map((r, i) => [r, 1 + ((i * 7) % 11) / 4] as const);
  const riderWeightsByVehicle: Record<Vehicle, typeof riderWeights> = {
    motorcycle: riderWeights.filter(([r]) => r.vehicle === "motorcycle"),
    car: riderWeights.filter(([r]) => r.vehicle === "car"),
  };

  // ---------- customers ----------

  const TIERS: LoyaltyTier[] = ["silver", "gold", "platinum"];
  const customers: Customer[] = Array.from({ length: 260 }, (_, i) => {
    const name = personName();
    return {
      id: `c${i + 1}`,
      name,
      initials: initialsOf(name),
      email: emailOf(name),
      phone: phone(),
      joinedAt: iso(NOW - int(3, 700) * DAY),
      zoneId: pickZone().id,
      ordersCount: 0,
      totalSpent: 0,
      tier: "silver",
      points: 0,
      walletBalance: chance(0.4) ? int(5, 240) : 0,
      status: i % 53 === 7 ? "blocked" : "active",
    };
  });
  // Long tail of order frequency; about 30% of customers are dormant (rarely order).
  const customerWeights = customers.map((c, i) => [c, (1 / Math.pow(1 + i / 12, 0.75)) * (i % 10 < 3 ? 0.04 : 1)] as const);

  // ---------- orders ----------

  const HOUR_WEIGHTS = [0.4, 0.25, 0.15, 0.1, 0.1, 0.15, 0.3, 0.6, 1.0, 1.2, 1.3, 1.6, 2.2, 2.3, 1.8, 1.4, 1.4, 1.6, 2.0, 2.5, 2.7, 2.4, 1.6, 0.9];
  const HOUR_ENTRIES = HOUR_WEIGHTS.map((w, h) => [h, w] as const);
  // getDay(): 0 Sun … 6 Sat. UAE weekend is Sat–Sun; Friday evenings are busy too.
  const WEEKDAY_FACTOR = [1.12, 0.94, 0.96, 0.98, 1.02, 1.12, 1.22];

  const CONTENTS: Record<ServiceType, string[]> = {
    send: ["Documents", "Books", "Clothes", "Keys", "Gift box", "Laptop", "Phone charger", "Passport copies"],
    receive: ["Parcel", "Documents", "Shoes", "Online order", "Laptop bag", "Spare parts"],
    shopping: ["Groceries", "Medicine", "Coffee & snacks", "Baby supplies", "Cleaning supplies"],
    store: ["Food order", "Groceries", "Medicine", "Flowers", "Electronics", "Clothing"],
  };
  const STORE_CONTENTS: Record<StoreCategory, string> = {
    restaurant: "Food order",
    grocery: "Groceries",
    pharmacy: "Medicine",
    retail: "Clothing",
    electronics: "Electronics",
    flowers: "Flowers",
  };
  const CANCEL_REASONS = ["Customer changed their mind", "Rider couldn't reach the sender", "Wrong address", "Store closed", "Took too long to find a rider", "Duplicate order"];
  const RATING_COMMENTS = ["Super fast, thank you!", "Rider was very polite.", "Package arrived safely.", "Great service as always.", "A bit late but fine.", "Perfect, will use again.", "Called before arriving — appreciated."];
  const BASE_FEE: Record<Vehicle, number> = { motorcycle: 15, car: 25 };
  const PER_KM: Record<Vehicle, number> = { motorcycle: 3, car: 4 };

  function makeStop(zone: Zone, contactName: string, notes?: string): Stop {
    const pos = jitter(zone);
    return {
      address: `${pick(["Building", "Villa", "Tower", "Apt"])} ${int(1, 120)}, ${pick(STREETS[zone.id])}, ${zone.name.en}`,
      zoneId: zone.id,
      contactName,
      contactPhone: phone(),
      ...pos,
      notes,
    };
  }

  let orderSeq = 10000;
  let txnSeq = 780000;
  const rawOrders: Order[] = [];

  function buildOrder(createdMs: number, forcedStatus?: OrderStatus): Order {
    const service = weighted<ServiceType>([["send", 0.38], ["store", 0.32], ["receive", 0.15], ["shopping", 0.15]]);
    const customer = weighted(customerWeights);
    const store = service === "store" ? pick(activeStores) : undefined;
    const packageSize: PackageSize = weighted([["small", 0.62], ["medium", 0.28], ["large", 0.1]]);
    const vehicle: Vehicle = packageSize === "large" || chance(0.12) ? "car" : "motorcycle";
    const speed = chance(0.3) ? "express" : "standard";

    const pickupZone = store ? zoneById(store.zoneId) : pickZone();
    const pickup: Stop = store
      ? { address: store.address, zoneId: store.zoneId, contactName: store.name, contactPhone: store.phone, lat: store.lat, lng: store.lng }
      : makeStop(pickupZone, service === "receive" ? personName() : customer.name);
    const dropCount = service === "store" && chance(0.1) ? int(2, 3) : 1;
    const dropoffs = Array.from({ length: dropCount }, () =>
      makeStop(nearbyZone(pickupZone), service === "send" || service === "store" ? personName() : customer.name, chance(0.3) ? pick(["Call on arrival.", "Leave at reception.", "Please don't ring the bell.", "Gate code 4521."]) : undefined),
    );
    let distanceKm = 0;
    let prev: { lat: number; lng: number } = pickup;
    for (const d of dropoffs) {
      distanceKm += haversineKm(prev, d) * 1.3;
      prev = d;
    }
    distanceKm = Math.max(1.2, round2(distanceKm));
    distanceKm = Math.round(distanceKm * 10) / 10;

    let fee = BASE_FEE[vehicle] + PER_KM[vehicle] * distanceKm;
    if (speed === "express") fee *= 1.5;
    if (service === "shopping") fee += 20;
    fee = Math.round(fee);
    const promoCode = chance(0.12) ? pick(["WELCOME10", "RUSH10", "WEEKEND15", "FREEDEL"]) : undefined;
    const discount = promoCode ? Math.min(fee - 5, promoCode === "FREEDEL" ? fee - 5 : promoCode === "WEEKEND15" ? 15 : 10) : 0;
    const tip = weighted([[0, 0.6], [5, 0.2], [10, 0.13], [15, 0.07]]);
    const total = fee - discount + tip;
    const etaLow = Math.round(10 + distanceKm * (speed === "express" ? 2.2 : 3));
    const etaMinutes: [number, number] = [etaLow, etaLow + 10];
    const paymentMethod: PaymentMethod = weighted([["card", 0.58], ["cash", 0.27], ["wallet", 0.15]]);

    // Status from the order's age.
    const ageMin = (NOW - createdMs) / MIN;
    let status: OrderStatus;
    if (forcedStatus) status = forcedStatus;
    else if (ageMin < 4) status = "finding-rider";
    else if (ageMin < 14) status = chance(0.85) ? "rider-assigned" : "finding-rider";
    else if (ageMin < etaLow + 12) status = chance(0.9) ? "picked-up" : "rider-assigned";
    else status = chance(0.935) ? "delivered" : "cancelled";

    const assignAt = createdMs + int(1, 6) * MIN;
    const pickedAt = assignAt + int(6, 14) * MIN;
    const durationMinutes = Math.round(etaLow - 4 + rand() * 18 + (speed === "express" ? -3 : 2));
    const deliveredAt = createdMs + durationMinutes * MIN;
    const hasRider = status !== "finding-rider" && status !== "scheduled" && !(status === "cancelled" && chance(0.5));
    const rider = hasRider ? weighted(riderWeightsByVehicle[vehicle]) : undefined;

    const t = (ms: number | null) => (ms == null ? null : iso(ms));
    const timeline: Order["timeline"] = [
      { key: "created", at: t(createdMs) },
      { key: "assigned", at: t(rider ? assignAt : null) },
      { key: "picked-up", at: t(status === "picked-up" || status === "delivered" ? pickedAt : null) },
      status === "cancelled"
        ? { key: "cancelled", at: t(createdMs + int(3, 20) * MIN) }
        : { key: "delivered", at: t(status === "delivered" ? deliveredAt : null) },
    ];

    const rated = status === "delivered" && chance(0.7);
    const rating = rated ? weighted([[5, 0.65], [4, 0.24], [3, 0.07], [2, 0.03], [1, 0.01]]) : undefined;
    const paid = paymentMethod !== "cash" || status === "delivered";
    const id = String(++orderSeq);

    return {
      id,
      code: `#APX-${id}`,
      service,
      status,
      createdAt: iso(createdMs),
      deliveredAt: status === "delivered" ? iso(deliveredAt) : undefined,
      customerId: customer.id,
      customerName: customer.name,
      storeId: store?.id,
      storeName: store?.name,
      riderId: rider?.id,
      riderName: rider?.name,
      pickup,
      dropoffs,
      vehicle,
      speed,
      packageSize,
      contents: store ? STORE_CONTENTS[store.category] : pick(CONTENTS[service]),
      distanceKm,
      etaMinutes,
      durationMinutes: status === "delivered" ? durationMinutes : undefined,
      fee,
      tip,
      discount,
      total,
      paymentMethod,
      paymentStatus: status === "cancelled" ? (paymentMethod === "cash" ? "pending" : "refunded") : paid ? "paid" : "pending",
      transactionId: `TXN${++txnSeq}`,
      promoCode,
      timeline,
      rating,
      ratingComment: rating && rating >= 4 && chance(0.5) ? pick(RATING_COMMENTS) : undefined,
      cancelReason: status === "cancelled" ? pick(CANCEL_REASONS) : undefined,
    };
  }

  const DAYS = 60;
  const today0 = startOfDay(NOW);
  for (let d = DAYS - 1; d >= 0; d--) {
    const day0 = today0 - d * DAY;
    const dow = new Date(day0).getDay();
    const growth = 1 + (DAYS - d) * 0.005;
    const count = Math.round(44 * WEEKDAY_FACTOR[dow] * growth * float(0.9, 1.1));
    for (let k = 0; k < count; k++) {
      const hour = weighted(HOUR_ENTRIES);
      const ms = day0 + hour * HOUR + int(0, 59) * MIN + int(0, 59) * 1000;
      if (ms > NOW - 30_000) continue; // not in the future
      rawOrders.push(withSeed(d * 1000 + k, () => buildOrder(ms)));
    }
    if (d % 4 === 0) await yieldToMain();
  }
  // Make sure "right now" looks busy: a handful of fresh active orders.
  for (let k = 0; k < 9; k++) rawOrders.push(withSeed(900_000 + k, () => buildOrder(NOW - int(1, 40) * MIN - k * 20_000)));
  // Scheduled orders for the next two days.
  for (let k = 0; k < 12; k++) {
    withSeed(910_000 + k, () => {
      const o = buildOrder(NOW - int(10, 600) * MIN, "scheduled");
      o.scheduledFor = iso(startOfDay(NOW + int(1, 2) * DAY) + int(8, 20) * HOUR + pick([0, 15, 30, 45]) * MIN);
      o.timeline = o.timeline.map((s) => (s.key === "created" ? s : { ...s, at: null }));
      rawOrders.push(o);
    });
  }

  const orders: Order[] = rawOrders.sort((a, b) => newestFirst(a.createdAt, b.createdAt));
  await yieldToMain();
  const isActive = (s: OrderStatus) => s === "finding-rider" || s === "rider-assigned" || s === "picked-up";

  // ---------- derived stats ----------

  const weekAgo = NOW - 7 * DAY;
  const monthAgo = NOW - 30 * DAY;

  // Orders grouped once (same newest-first order as `orders`) instead of scanning every order per person.
  const createdMsOf = new Map(orders.map((o) => [o, Date.parse(o.createdAt)]));
  const groupBy = (key: (o: Order) => string | undefined) => {
    const m = new Map<string, Order[]>();
    for (const o of orders) {
      const k = key(o);
      if (k === undefined) continue;
      const list = m.get(k);
      if (list) list.push(o);
      else m.set(k, [o]);
    }
    return m;
  };
  const ordersByRider = groupBy((o) => o.riderId);
  const ordersByCustomer = groupBy((o) => o.customerId);
  const ordersByStore = groupBy((o) => o.storeId);

  riders.forEach((r, i) =>
    withSeed(500_000 + i, () => {
      const mine = ordersByRider.get(r.id) ?? [];
      const delivered = mine.filter((o) => o.status === "delivered");
      const earn = (from: number) =>
        Math.round(delivered.filter((o) => createdMsOf.get(o)! >= from).reduce((s, o) => s + o.fee * RIDER_SHARE + o.tip, 0));
      const rated = delivered.filter((o) => o.rating);
      const history = r.documents === "approved" ? int(120, 1800) : 0;
      r.deliveries = delivered.length + history;
      r.ratingCount = rated.length + Math.round(history * 0.6);
      r.rating = rated.length ? round2(Math.min(5, rated.reduce((s, o) => s + (o.rating ?? 0), 0) / rated.length + 0.08)) : 0;
      r.earningsToday = earn(today0);
      r.earningsWeek = earn(weekAgo);
      r.earningsMonth = earn(monthAgo);
      r.walletBalance = Math.round(r.earningsWeek * float(0.2, 0.6));
      const current = mine.find((o) => isActive(o.status));
      if (current) {
        r.status = "busy";
        r.currentOrderId = current.id;
        r.lastSeenAt = iso(NOW - int(5, 50) * 1000);
        // Place the rider along the route.
        const drop = current.dropoffs[0];
        const f = current.status === "rider-assigned" ? float(-0.35, -0.05) : float(0.2, 0.85);
        const from = current.pickup;
        const to = f < 0 ? { lat: from.lat - 0.01, lng: from.lng - 0.012 } : drop;
        const k = Math.abs(f);
        r.lat = from.lat + (to.lat - from.lat) * k;
        r.lng = from.lng + (to.lng - from.lng) * k;
        const target = current.status === "rider-assigned" ? from : drop;
        r.heading = Math.round(((Math.atan2(target.lng - r.lng, target.lat - r.lat) * 180) / Math.PI + 360) % 360);
      } else if (r.documents !== "approved") {
        r.status = "offline";
      } else if (r.id === "r7" || r.id === "r31") {
        r.status = "suspended";
      } else {
        r.status = chance(0.55) ? "online" : "offline";
        if (r.status === "online") r.lastSeenAt = iso(NOW - int(5, 120) * 1000);
      }
    }),
  );

  // Rider documents: number, expiry and review state per document. A few approved riders have a document
  // that expires within 30 days (or already expired) so the expiry warnings have something to show.
  const DOC_TYPES: RiderDocumentType[] = ["licence", "emirates-id", "registration", "insurance"];
  riders.forEach((r, i) =>
    withSeed(700_000 + i, () => {
      const pending = r.documents === "pending";
      const joined = Date.parse(r.joinedAt);
      const soonType = i % 7 === 3 ? pick(DOC_TYPES) : null;
      const expiredType = i % 13 === 5 ? pick(DOC_TYPES) : null;
      r.docs = DOC_TYPES.map((type): RiderDocument => {
        const number =
          type === "licence"
            ? String(int(1_000_000, 9_999_999))
            : type === "emirates-id"
              ? `784-${int(1975, 2003)}-${int(1_000_000, 9_999_999)}-${int(1, 9)}`
              : type === "registration"
                ? String(int(10_000_000, 99_999_999))
                : `POL-${int(10_000_000, 99_999_999)}`;
        const expiresInDays =
          type === expiredType ? -int(2, 15) : type === soonType ? int(3, 28) : type === "insurance" || type === "registration" ? int(45, 360) : int(120, 1400);
        return {
          type,
          number,
          expiresAt: iso(startOfDay(NOW + expiresInDays * DAY)),
          uploadedAt: iso(pending ? NOW - int(2, 50) * HOUR : joined - int(1, 3) * DAY),
          status: pending ? "pending" : "approved",
        };
      });
    }),
  );

  for (const c of customers) {
    const all = ordersByCustomer.get(c.id) ?? [];
    const mine = all.filter((o) => o.status !== "cancelled" && o.status !== "scheduled");
    const historyOrders = int(0, 18);
    const historySpend = historyOrders * int(22, 48);
    c.ordersCount = mine.length + historyOrders;
    c.totalSpent = Math.round(mine.reduce((s, o) => s + o.total, 0) + historySpend);
    c.lastOrderAt = all[0]?.createdAt;
    c.points = Math.round(c.totalSpent * 1.2) % 4200;
    c.tier = c.totalSpent > 2400 ? TIERS[2] : c.totalSpent > 900 ? TIERS[1] : TIERS[0];
  }

  for (const s of stores) {
    const mine = (ordersByStore.get(s.id) ?? []).filter((o) => o.status === "delivered");
    const history = s.status === "pending" ? 0 : int(80, 900);
    s.ordersCount = mine.length + history;
    s.revenue = Math.round(mine.reduce((sum, o) => sum + o.fee, 0) + history * 24);
  }

  await yieldToMain();

  // ---------- finance ----------

  const payoutWeeks = [0, 1, 2, 3];
  const payouts: Payout[] = [];
  for (const r of workingRiders) {
    for (const w of payoutWeeks) {
      const end = today0 - w * 7 * DAY;
      const start = end - 7 * DAY;
      const delivered = (ordersByRider.get(r.id) ?? []).filter((o) => {
        const t = createdMsOf.get(o)!;
        return o.status === "delivered" && t >= start && t < end + (w === 0 ? DAY : 0);
      });
      if (!delivered.length) continue;
      payouts.push({
        id: `p${r.id}-${w}`,
        riderId: r.id,
        riderName: r.name,
        amount: Math.round(delivered.reduce((s, o) => s + o.fee * RIDER_SHARE + o.tip, 0)),
        deliveries: delivered.length,
        periodStart: iso(start),
        periodEnd: iso(end),
        status: w === 0 ? "scheduled" : w === 1 ? "processing" : "paid",
      });
    }
  }
  payouts.sort((a, b) => newestFirst(a.periodEnd, b.periodEnd) || b.amount - a.amount);

  const transactions: Transaction[] = [];
  for (const o of orders) {
    if (o.status === "scheduled") continue;
    if (o.paymentMethod !== "cash" || o.status === "delivered") {
      transactions.push({
        id: `t-${o.id}`,
        code: o.transactionId,
        type: "payment",
        amount: o.total,
        method: o.paymentMethod,
        status: o.paymentStatus === "pending" ? "pending" : "completed",
        party: o.customerName,
        orderCode: o.code,
        createdAt: o.createdAt,
      });
    }
    if (o.status === "cancelled" && o.paymentStatus === "refunded") {
      transactions.push({
        id: `t-${o.id}-r`,
        code: `TXN${++txnSeq}`,
        type: "refund",
        amount: -o.total,
        method: o.paymentMethod,
        status: "completed",
        party: o.customerName,
        orderCode: o.code,
        createdAt: o.timeline[3].at ?? o.createdAt,
      });
    }
  }
  for (const p of payouts) {
    if (p.status === "scheduled") continue;
    transactions.push({
      id: `t-${p.id}`,
      code: `PAY${++txnSeq}`,
      type: "payout",
      amount: -p.amount,
      method: "bank",
      status: p.status === "paid" ? "completed" : "pending",
      party: p.riderName,
      createdAt: iso(Date.parse(p.periodEnd) + 10 * HOUR),
    });
  }
  for (let k = 0; k < 70; k++) {
    const c = weighted(customerWeights);
    transactions.push({
      id: `t-top-${k}`,
      code: `TXN${++txnSeq}`,
      type: "topup",
      amount: pick([50, 100, 150, 200, 300]),
      method: "card",
      status: chance(0.04) ? "failed" : "completed",
      party: c.name,
      createdAt: iso(NOW - int(5, 60 * 24 * 40) * MIN),
    });
  }
  transactions.sort((a, b) => newestFirst(a.createdAt, b.createdAt));
  await yieldToMain();

  // ---------- support ----------

  const SUBJECTS: Record<TicketCategory, string[]> = {
    order: ["Package arrived damaged", "Order marked delivered but not received", "Rider went to the wrong address", "Delivery took too long", "Item missing from store order", "Need to change drop-off address"],
    payment: ["Charged twice for one order", "Refund not received", "Promo code didn't apply", "Cash change not returned", "Wallet top-up failed"],
    account: ["Can't verify my phone number", "Want to delete my account", "Update store bank details", "Rider documents re-upload", "Change account email"],
    technical: ["App crashes on checkout", "Map not loading", "Notifications not arriving", "Can't upload profile photo", "Live tracking stuck"],
  };
  const AGENTS = ["Noura Al Hashimi", "Daniel Reyes", "Aisha Khan"];
  const FIRST_MESSAGES: Record<TicketCategory, string> = {
    order: "Hi, I have a problem with my delivery. Can you please check what happened?",
    payment: "Hello, there's an issue with a payment on my account. Please help.",
    account: "Hi team, I need help with my account settings.",
    technical: "The app isn't working as expected. I tried restarting but it didn't help.",
  };
  const AGENT_REPLIES = [
    "Thanks for reaching out! I'm looking into this now and will update you shortly.",
    "Sorry for the trouble. I've escalated this to our operations team.",
    "I've checked the order details and issued a fix. Could you confirm it's resolved on your side?",
    "We've processed the refund — it should appear within 3–5 business days.",
  ];
  const FOLLOW_UPS = ["Thank you, waiting for your update.", "Any news on this?", "Yes, it's working now. Thanks!", "Still the same issue unfortunately."];

  let ticketSeq = 2040;
  const tickets: Ticket[] = Array.from({ length: 46 }, (_, i) => withSeed(600_000 + i, (): Ticket => {
    const category = weighted<TicketCategory>([["order", 0.42], ["payment", 0.24], ["account", 0.16], ["technical", 0.18]]);
    const status = weighted<TicketStatus>([["open", 0.22], ["in-progress", 0.26], ["resolved", 0.34], ["closed", 0.18]]);
    const priority = weighted<TicketPriority>([["low", 0.25], ["medium", 0.4], ["high", 0.25], ["urgent", 0.1]]);
    const requesterType = weighted([["customer", 0.7], ["rider", 0.16], ["store", 0.14]] as const);
    const requester =
      requesterType === "customer" ? weighted(customerWeights) : requesterType === "rider" ? pick(workingRiders) : pick(stores);
    const createdMs = NOW - (i < 8 ? int(5, 300) * MIN : int(1, 28) * DAY - int(0, 600) * MIN);
    const order = category === "order" || category === "payment" ? orders.find((o) => createdMsOf.get(o)! < createdMs && chance(0.08)) : undefined;
    const assignee = status === "open" ? undefined : pick(AGENTS);
    const messages: TicketMessage[] = [{ id: "m1", from: "requester", author: requester.name, body: FIRST_MESSAGES[category], at: iso(createdMs) }];
    let at = createdMs;
    const replies = status === "open" ? 0 : status === "in-progress" ? int(1, 2) : int(2, 3);
    for (let k = 0; k < replies; k++) {
      at += int(8, 180) * MIN;
      if (at > NOW) break;
      const agentTurn = k % 2 === 0;
      messages.push({
        id: `m${k + 2}`,
        from: agentTurn ? "agent" : "requester",
        author: agentTurn ? assignee ?? AGENTS[0] : requester.name,
        body: agentTurn ? pick(AGENT_REPLIES) : pick(FOLLOW_UPS),
        at: iso(at),
      });
    }
    return {
      id: `tk${i + 1}`,
      code: `#TCK-${++ticketSeq}`,
      subject: pick(SUBJECTS[category]),
      category,
      status,
      priority,
      requesterType,
      requesterId: requester.id,
      requesterName: requester.name,
      orderCode: order?.code,
      assignee,
      createdAt: iso(createdMs),
      updatedAt: messages[messages.length - 1].at,
      messages,
    };
  })).sort((a, b) => newestFirst(a.updatedAt, b.updatedAt));

  // ---------- promotions ----------

  const promoUsage = (code: string) => orders.filter((o) => o.promoCode === code);
  const promoDef = (
    id: string,
    code: string,
    description: string,
    type: Promotion["type"],
    value: number,
    minOrder: number,
    usageLimit: number | null,
    audience: Promotion["audience"],
    startDays: number,
    endDays: number,
    status: Promotion["status"],
  ): Promotion => {
    const used = promoUsage(code);
    return withSeed(hashKey(code), () => {
      // Codes not seen in the generated orders get plausible history; scheduled ones haven't been used yet.
      const usageCount = status === "scheduled" ? 0 : used.length || int(40, 600);
      const perUse = type === "fixed" ? value : type === "percent" ? Math.round((32 * value) / 100) : 22;
      const revenueImpact = status === "scheduled" ? 0 : used.reduce((s, o) => s + o.discount, 0) || usageCount * perUse;
      return {
        id,
        code,
        description,
        type,
        value,
        minOrder,
        usageCount,
        usageLimit,
        audience,
        startsAt: iso(today0 + startDays * DAY),
        endsAt: iso(today0 + endDays * DAY),
        status,
        revenueImpact,
      };
    });
  };
  const promotions: Promotion[] = [
    promoDef("pr1", "WELCOME10", "AED 10 off the first delivery", "fixed", 10, 0, null, "new", -120, 240, "active"),
    promoDef("pr2", "RUSH10", "AED 10 off express deliveries", "fixed", 10, 30, 5000, "all", -45, 15, "active"),
    promoDef("pr3", "WEEKEND15", "AED 15 off every weekend", "fixed", 15, 40, 3000, "all", -30, 60, "active"),
    promoDef("pr4", "FREEDEL", "Free delivery for Gold members", "free-delivery", 0, 0, 1500, "gold", -20, 10, "active"),
    promoDef("pr5", "STORE20", "20% off delivery fees for partner stores", "percent", 20, 0, null, "stores", -60, 120, "paused"),
    promoDef("pr6", "NATIONALDAY", "25% off for UAE National Day", "percent", 25, 25, 10000, "all", 1, 4, "scheduled"),
    promoDef("pr7", "NEWYEAR27", "AED 20 off on New Year's Eve", "fixed", 20, 50, 4000, "all", 30, 32, "scheduled"),
    promoDef("pr8", "SUMMER26", "15% off all summer", "percent", 15, 0, 8000, "all", -150, -60, "expired"),
    promoDef("pr9", "RAMADAN26", "Free delivery after Iftar", "free-delivery", 0, 30, 6000, "all", -260, -230, "expired"),
  ];

  // ---------- team / notifications / settings ----------

  const team: TeamMember[] = [
    { id: "a1", name: "Ahmed Khaled", initials: "AK", email: "ahmed@apexaora.ae", role: "owner", status: "active", lastActiveAt: iso(NOW - 2 * MIN) },
    { id: "a2", name: "Noura Al Hashimi", initials: "NA", email: "noura@apexaora.ae", role: "support", status: "active", lastActiveAt: iso(NOW - 14 * MIN) },
    { id: "a3", name: "Daniel Reyes", initials: "DR", email: "daniel@apexaora.ae", role: "support", status: "active", lastActiveAt: iso(NOW - 3 * HOUR) },
    { id: "a4", name: "Aisha Khan", initials: "AK", email: "aisha@apexaora.ae", role: "support", status: "active", lastActiveAt: iso(NOW - 26 * HOUR) },
    { id: "a5", name: "Omar Haddad", initials: "OH", email: "omar@apexaora.ae", role: "dispatcher", status: "active", lastActiveAt: iso(NOW - 6 * MIN) },
    { id: "a6", name: "Priya Menon", initials: "PM", email: "priya@apexaora.ae", role: "finance", status: "active", lastActiveAt: iso(NOW - 2 * DAY) },
    { id: "a7", name: "Rashid Al Marri", initials: "RA", email: "rashid@apexaora.ae", role: "admin", status: "active", lastActiveAt: iso(NOW - 5 * HOUR) },
    { id: "a8", name: "Sara Al Mansoori", initials: "SA", email: "sara@apexaora.ae", role: "dispatcher", status: "invited" },
  ];

  const latestCancelled = orders.find((o) => o.status === "cancelled");
  const urgentTicket = tickets.find((t) => t.priority === "urgent" && t.status !== "closed") ?? tickets[0];
  const pendingStore = stores.find((s) => s.status === "pending") ?? stores[0];
  const pendingRider = riders.find((r) => r.documents === "pending") ?? riders[0];
  const finding = orders.find((o) => o.status === "finding-rider") ?? orders[0];

  const notifications: AdminNotification[] = [
    {
      id: "n1", kind: "order", read: false, createdAt: iso(NOW - 2 * MIN), href: `/orders/${finding.id}`,
      title: { en: `${finding.code} is waiting for a rider`, ar: `الطلب ${finding.code} بانتظار مندوب` },
      body: { en: "No rider has accepted yet. Assign one manually?", ar: "لم يقبل أي مندوب الطلب بعد. هل تريد تعيين مندوب يدويًا؟" },
    },
    {
      id: "n2", kind: "ticket", read: false, createdAt: iso(NOW - 9 * MIN), href: `/support?ticket=${urgentTicket.id}`,
      title: { en: `Urgent ticket ${urgentTicket.code}`, ar: `تذكرة عاجلة ${urgentTicket.code}` },
      body: { en: urgentTicket.subject, ar: urgentTicket.subject },
    },
    {
      id: "n3", kind: "store", read: false, createdAt: iso(NOW - 48 * MIN), href: `/stores?store=${pendingStore.id}`,
      title: { en: "New store waiting for approval", ar: "متجر جديد بانتظار الموافقة" },
      body: { en: `${pendingStore.name} signed up and submitted its documents.`, ar: `سجّل ${pendingStore.name} وأرسل مستنداته.` },
    },
    {
      id: "n4", kind: "rider", read: false, createdAt: iso(NOW - 2 * HOUR), href: `/riders/${pendingRider.id}`,
      title: { en: "Rider documents to review", ar: "مستندات مندوب للمراجعة" },
      body: { en: `${pendingRider.name} uploaded a driving licence and Emirates ID.`, ar: `رفع ${pendingRider.name} رخصة القيادة والهوية الإماراتية.` },
    },
    {
      id: "n5", kind: "order", read: true, createdAt: iso(NOW - 3 * HOUR), href: latestCancelled ? `/orders/${latestCancelled.id}` : undefined,
      title: { en: `${latestCancelled?.code ?? "An order"} was cancelled`, ar: `تم إلغاء الطلب ${latestCancelled?.code ?? ""}` },
      body: { en: latestCancelled?.cancelReason ?? "", ar: "راجع سبب الإلغاء في تفاصيل الطلب." },
    },
    {
      id: "n6", kind: "system", read: true, createdAt: iso(NOW - 20 * HOUR),
      title: { en: "Weekly payouts are being processed", ar: "جارٍ تحويل مستحقات المناديب الأسبوعية" },
      body: { en: "Rider payouts for last week will reach their bank accounts within 2 days.", ar: "ستصل مستحقات الأسبوع الماضي إلى حسابات المناديب خلال يومين." },
    },
    {
      id: "n7", kind: "system", read: true, createdAt: iso(NOW - 2 * DAY),
      title: { en: "Record day!", ar: "يوم قياسي!" },
      body: { en: "Yesterday's orders beat the previous best by 12%.", ar: "تجاوزت طلبات الأمس أفضل رقم سابق بنسبة 12٪." },
    },
  ];

  const settings: Settings = {
    pricing: {
      baseFee: { ...BASE_FEE },
      perKm: { ...PER_KM },
      expressMultiplier: 1.5,
      shoppingFee: 20,
      minimumFee: 15,
      cancellationFee: 5,
      riderShare: RIDER_SHARE,
      storeCommission: 0.1,
    },
    general: {
      companyName: "APEX AORA",
      trn: "", // add the 15-digit Tax Registration Number once the company is VAT-registered
      supportEmail: "support@apexaora.ae",
      supportPhone: "+971 4 555 0199",
      currency: "AED",
      timezone: "Asia/Dubai",
      autoAssign: true,
      maxAssignRadiusKm: 5,
      allowCash: true,
      allowScheduling: true,
      maintenanceMode: false,
      notifyNewStore: true,
      notifyUrgentTicket: true,
      notifyDailyReport: false,
    },
  };

  await yieldToMain();

  // ---------- audit log ----------

  /** Recent console activity by the team, built from the sample data above (newest first). */
  const member = (id: string) => {
    const m = team.find((x) => x.id === id)!;
    return { name: m.name, role: m.role };
  };
  const byName = (name: string) => {
    const m = team.find((x) => x.name === name);
    return m ? { name: m.name, role: m.role } : member("a2");
  };
  const twoWeeks = NOW - 14 * DAY;
  const audit: AuditEntry[] = [];
  let auditSeq = 0;
  const log = (at: number, actor: AuditEntry["actor"], action: AuditEntry["action"], target: AuditEntry["target"], meta?: AuditEntry["meta"]) =>
    audit.push({ id: `au${++auditSeq}`, at: iso(at), actor, action, target, meta });

  withSeed(800_000, () => {
    // Sign-ins: everyone active opened the console today or recently.
    for (const m of team.filter((x) => x.status === "active" && x.lastActiveAt)) {
      log(Date.parse(m.lastActiveAt!) - int(20, 300) * MIN, { name: m.name, role: m.role }, "session.signedIn", { type: "session", id: m.id, label: m.email });
    }
    // Dispatcher assignments on recent orders.
    orders
      .filter((o) => o.riderId && o.timeline[1].at && Date.parse(o.createdAt) > NOW - 2 * DAY)
      .filter((_, i) => i % 9 === 0)
      .slice(0, 10)
      .forEach((o) => log(Date.parse(o.timeline[1].at!), member("a5"), "order.assigned", { type: "order", id: o.id, label: o.code }, { text: o.riderName }));
    // Dispatcher cancellations.
    orders
      .filter((o) => o.status === "cancelled" && Date.parse(o.createdAt) > NOW - 6 * DAY)
      .slice(0, 4)
      .forEach((o) => log(Date.parse(o.timeline[3].at ?? o.createdAt), member("a5"), "order.cancelled", { type: "order", id: o.id, label: o.code }, { reason: o.cancelReason }));
    // Support replies on tickets.
    for (const tk of tickets) {
      for (const m of tk.messages) {
        if (m.from !== "agent" || Date.parse(m.at) < twoWeeks) continue;
        log(Date.parse(m.at), byName(m.author), "ticket.replied", { type: "ticket", id: tk.id, label: tk.code });
      }
    }
    // Blocked customers.
    customers
      .filter((c) => c.status === "blocked")
      .forEach((c) => log(NOW - int(1, 13) * DAY - int(0, 600) * MIN, member("a2"), "customer.status", { type: "customer", id: c.id, label: c.name }, { status: { group: "account", value: "blocked" } }));
    // Goodwill credit after a late delivery.
    const late = orders.find((o) => o.status === "delivered" && (o.durationMinutes ?? 0) > o.etaMinutes[1] + 8 && Date.parse(o.createdAt) > NOW - 5 * DAY);
    if (late) {
      const c = customers.find((x) => x.id === late.customerId)!;
      log(Date.parse(late.deliveredAt ?? late.createdAt) + 3 * HOUR, member("a3"), "customer.credit", { type: "customer", id: c.id, label: c.name }, { amount: 15, reason: `Late delivery ${late.code}` });
    }
    // Finance: last week's payouts.
    payouts
      .filter((p) => p.status === "paid")
      .slice(0, 8)
      .forEach((p) => log(Date.parse(p.periodEnd) + 10 * HOUR + int(0, 90) * MIN, member("a6"), "payout.paid", { type: "payout", id: p.id, label: p.riderName }, { amount: p.amount }));
    // Rider onboarding.
    riders
      .filter((r) => r.documents === "approved" && Date.parse(r.joinedAt) > twoWeeks)
      .forEach((r) => log(Date.parse(r.joinedAt) + int(2, 20) * HOUR, member("a7"), "rider.documentsApproved", { type: "rider", id: r.id, label: r.name }));
    // Owner: pricing review, promotions, team.
    log(NOW - 5 * DAY - 3 * HOUR, member("a1"), "settings.updated", { type: "settings", id: "pricing", label: "Pricing" }, { text: "pricing" });
    log(NOW - 9 * DAY - 2 * HOUR, member("a1"), "promotion.created", { type: "promotion", id: "pr6", label: "NATIONALDAY" });
    log(NOW - 3 * DAY - 5 * HOUR, member("a1"), "promotion.created", { type: "promotion", id: "pr7", label: "NEWYEAR27" });
    log(NOW - 2 * DAY - 1 * HOUR, member("a1"), "promotion.status", { type: "promotion", id: "pr5", label: "STORE20" }, { status: { group: "promo", value: "paused" } });
    log(NOW - 26 * HOUR, member("a1"), "team.invited", { type: "team", id: "a8", label: "Sara Al Mansoori" }, { status: { group: "role", value: "dispatcher" } });
  });

  const auditLog: AuditEntry[] = audit.sort((a, b) => newestFirst(a.at, b.at));

  // ---------- broadcasts ----------

  const activeCustomers = customers.filter((c) => c.status === "active");
  const broadcasts: Broadcast[] = [
    {
      id: "bc4",
      title: { en: "UAE National Day: 25% off 🇦🇪", ar: "اليوم الوطني: خصم 25٪ 🇦🇪" },
      body: { en: "Celebrate with 25% off every delivery for 3 days. Use code NATIONALDAY at checkout.", ar: "احتفل معنا بخصم 25٪ على كل توصيل لمدة 3 أيام. استخدم الرمز NATIONALDAY عند الدفع." },
      audience: "all-customers",
      status: "scheduled",
      audienceSize: activeCustomers.length,
      createdAt: iso(NOW - 9 * DAY),
      createdBy: "Ahmed Khaled",
      scheduledFor: iso(startOfDay(NOW + DAY) + 9 * HOUR),
    },
    {
      id: "bc3",
      title: { en: "Weekend deal: AED 15 off", ar: "عرض نهاية الأسبوع: خصم 15 درهمًا" },
      body: { en: "Sending something this weekend? Get AED 15 off orders above AED 40 with WEEKEND15.", ar: "سترسل شيئًا في نهاية الأسبوع؟ احصل على خصم 15 درهمًا للطلبات فوق 40 درهمًا مع الرمز WEEKEND15." },
      audience: "all-customers",
      status: "sent",
      audienceSize: activeCustomers.length,
      createdAt: iso(NOW - 3 * DAY - 2 * HOUR),
      createdBy: "Ahmed Khaled",
      sentAt: iso(NOW - 3 * DAY),
    },
    {
      id: "bc2",
      title: { en: "Rain expected tonight", ar: "توقعات بهطول أمطار الليلة" },
      body: { en: "Ride safe: slow down, keep your distance and use your lights. Pause deliveries if roads flood.", ar: "قُد بأمان: خفّف السرعة وحافظ على المسافة وشغّل الأضواء. أوقف التوصيل مؤقتًا إذا غمرت المياه الطرق." },
      audience: "online-riders",
      status: "sent",
      audienceSize: riders.filter((r) => r.status === "online" || r.status === "busy").length,
      createdAt: iso(NOW - 8 * DAY - HOUR),
      createdBy: "Rashid Al Marri",
      sentAt: iso(NOW - 8 * DAY - HOUR),
    },
    {
      id: "bc1",
      title: { en: "New: schedule pickups ahead", ar: "جديد: جدولة الاستلام مسبقًا" },
      body: { en: "Partner stores can now book pickups up to 7 days ahead from the app.", ar: "يمكن للمتاجر الشريكة الآن حجز الاستلام حتى 7 أيام مسبقًا من التطبيق." },
      audience: "stores",
      status: "sent",
      audienceSize: stores.filter((x) => x.status === "active").length,
      createdAt: iso(NOW - 12 * DAY),
      createdBy: "Ahmed Khaled",
      sentAt: iso(NOW - 12 * DAY + 30 * MIN),
    },
  ];

  return { auditLog, broadcasts, orders, riders, customers, stores, tickets, transactions, payouts, promotions, team, notifications, settings };
}

export type SampleData = Awaited<ReturnType<typeof generateSampleData>>;
