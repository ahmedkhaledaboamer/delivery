import type { FlowType, Speed, Vehicle } from "@/store/slices/deliverySlice";

export type OrderStatus = "finding-rider" | "rider-assigned" | "picked-up" | "delivered" | "cancelled" | "scheduled";

/** How the customer pays. Mirrors the dashboard's PaymentMethod. */
export type PaymentMethod = "cash" | "card" | "wallet";

export type OrderStop = {
  address: string;
  contactName: string;
  contactPhone: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
};

export type Rider = {
  name: string;
  initials: string;
  rating: number;
  vehicle: string;
  plate: string;
  phone: string;
};

/** Last position the rider's phone reported. */
export type RiderLocation = { latitude: number; longitude: number; at: string };

export type TimelineStep = { label: string; time: string | null };

export type Order = {
  id: string;
  code: string; // "#APX-10428"
  flow: FlowType;
  status: OrderStatus;
  createdAt: string; // ISO
  scheduledFor?: string; // ISO
  pickup: OrderStop;
  dropoffs: OrderStop[]; // store "multiple orders" can have several
  packageSize: string; // "Small box"
  contents: string; // "Books"
  vehicle: Vehicle;
  speed?: Speed;
  distanceKm: number;
  etaMinutes: [number, number];
  fee: number; // AED, VAT-inclusive
  tip: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  transactionId: string;
  paidAt: string;
  promoCode?: string;
  /** Loyalty points spent on this order (part of `discount`). */
  pointsRedeemed?: number;
  rider?: Rider;
  riderLocation?: RiderLocation;
  acceptedAt?: string; // ISO — rider accepted
  pickedUpAt?: string; // ISO
  deliveredAt?: string; // ISO
  timeline: TimelineStep[];
  rating?: number;
  ratingComment?: string;
  cancelReason?: string;
  /** AED charged because the order was cancelled after a rider was assigned. */
  cancellationFee?: number;
  /** AED given back after a cancellation (card: back to the card, wallet: back to the wallet). */
  refundAmount?: number;
};

export type CreateOrderInput = {
  flow: FlowType;
  vehicle: Vehicle;
  speed: Speed | null;
  pickup: OrderStop;
  dropoffs: OrderStop[];
  contents: string;
  tip: number;
  /** Delivery fee(s) only — what a free-delivery promo waives. */
  deliveryFee: number;
  /** Delivery + service fees (personal shopping) before discounts. */
  fee: number;
  paymentMethod: PaymentMethod;
  /** Validated again by the server; the server computes the discount, never the app. */
  promoCode?: string;
  usePoints?: boolean;
  /** ISO time for a scheduled delivery; omitted = as soon as possible. */
  scheduledFor?: string;
  /** Total estimated road distance (km). Falls back to 4.2 km when missing. */
  distanceKm?: number;
  /** Delivery window in minutes after pickup. Falls back to [25, 35] when missing. */
  etaMinutes?: [number, number];
};

export type Address = {
  id: string;
  label: string;
  address: string;
  icon: "home" | "work" | "other";
  latitude?: number;
  longitude?: number;
};

export type AddAddressInput = Omit<Address, "id">;

/** A saved card. Only the brand and last digits are ever stored on the phone. */
export type PaymentCard = { id: string; brand: "visa" | "mastercard"; last4: string; expiry: string };

export type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  avatar?: string;
  addresses: Address[];
  cards: PaymentCard[];
};

export type NotificationKind = "rider" | "picked-up" | "confirmed" | "delivered" | "welcome" | "ticket";

export type Notification = {
  id: string;
  /** English fallback text (what the server sends); the app shows a translated version when it knows the kind. */
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  kind: NotificationKind;
  /** Order the notification is about — used to open the right screen when tapped. */
  orderId?: string;
  ticketId?: string;
  /** Values for the translated text: order code, rider / receiver name. */
  meta?: { code?: string; name?: string };
};

export type WalletTransactionKind = "topup" | "payment" | "refund" | "cancellation-fee";
export type WalletTransaction = {
  id: string;
  kind: WalletTransactionKind;
  date: string; // ISO
  /** Signed AED: + money in, - money out. */
  amount: number;
  orderCode?: string;
};
export type Wallet = { balance: number; transactions: WalletTransaction[] };

export type LoyaltyTier = "silver" | "gold" | "platinum";
export type LoyaltyReward = { id: string; title: string; subtitle: string; points: number };
export type LoyaltyHistoryKind = "earned" | "used" | "returned" | "reward";
export type LoyaltyHistory = {
  id: string;
  kind: LoyaltyHistoryKind;
  date: string; // ISO
  points: number;
  orderCode?: string;
  /** Reward title, for kind "reward". */
  title?: string;
};
export type Loyalty = {
  points: number;
  tier: string;
  tierKey: LoyaltyTier;
  nextTier: string;
  tierProgress: number; // 0..1
  tierTarget: number;
  rewards: LoyaltyReward[];
  history: LoyaltyHistory[];
};

export type TicketStatus = "in-progress" | "resolved" | "closed";
export type TicketMessage = { id: string; from: "customer" | "agent"; author: string; body: string; at: string /* ISO */ };
export type Ticket = {
  id: string;
  code: string; // "#TCK-2041" — same format as the dashboard
  /** Issue type value (stable English, e.g. "Order Issue"); shown translated. */
  title: string;
  orderCode?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  status: TicketStatus;
  category: "order" | "payment" | "account" | "technical";
  messages: TicketMessage[];
};

export type CreateTicketInput = {
  issueType: string;
  relatedTo: "order" | "account";
  orderNumber?: string;
  description: string;
  attachmentNames: string[];
};

// ---------- driver documents ----------

export type DocumentsStatus = "pending" | "approved" | "rejected";

/** One identity / vehicle document: number + expiry (ISO date) where the document has them, and a photo. */
export type DriverDocument = { number?: string; expiry?: string; photo: string };

export type DriverDocumentsInput = {
  licence: DriverDocument;
  emiratesId: DriverDocument;
  /** Vehicle registration card (Mulkiya). */
  mulkiya: DriverDocument;
};

export type DriverDocuments = DriverDocumentsInput & {
  status: DocumentsStatus;
  submittedAt: string; // ISO
  reviewedAt?: string; // ISO
  rejectionReason?: string;
};
