/**
 * Fake backend + TanStack Query hooks for the driver (rider) app.
 * Works on the same in-memory database as the customer app (./mock.ts), so a job the driver
 * accepts / picks up / delivers updates the customer's order, tracking screen and notifications live.
 * Replace the mock functions with `api.get/post(...)` calls when the real backend exists.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mockDb, mockPushNotification, mockReady, releaseDueScheduled, saveMockDb } from "./mock";
import { queryKeys } from "./hooks";
import type { DriverDocuments, DriverDocumentsInput, Order, Rider } from "./types";
import type { Vehicle } from "@/store/slices/deliverySlice";
import { POINTS_EARNED_PER_AED, quoteRoute } from "@/lib/pricing";

/** Order with the extra timestamps the driver app records. */
export type DriverJob = Order & {
  arrivedPickupAt?: string;
  arrivedDropoffAt?: string;
};

/** Who the driver is — taken from the signed-in user + vehicle details. */
export type DriverIdentity = { name: string; phone: string; vehicle: Vehicle; plate: string };

const delay = async (ms = 400) => {
  await mockReady();
  await new Promise((r) => setTimeout(r, ms));
};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const digits = (phone: string) => phone.replace(/\D/g, "");
const samePhone = (a?: string, b?: string) => !!a && !!b && digits(a) === digits(b);
const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const jobs = () => mockDb.orders as DriverJob[];

const findJob = (id: string) => {
  const job = jobs().find((o) => o.id === id);
  if (!job) throw new Error("Order not found");
  return job;
};

/** Sets the time on a timeline step ("Rider assigned" = 1, "Picked up" = 2, "Delivered" = 3). */
function stampTimeline(job: DriverJob, prefix: string, fallbackIndex: number) {
  const step = job.timeline.find((s) => s.label.toLowerCase().startsWith(prefix)) ?? job.timeline[fallbackIndex];
  if (step) step.time = hhmm();
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

/** What the driver earns for a job: 80% of the delivery fee plus the full tip. */
export const jobEarning = (o: Order) => Math.round(o.fee * 0.8) + (o.tip || 0);

/** True when the job belongs to this driver. */
export const isMine = (o: Order, me: { phone: string }) => samePhone(o.rider?.phone, me.phone);

/** Routes used by the dev-only "demo request" button (real Dubai coordinates, so the map and pricing work). */
const DEMO_ROUTES = [
  {
    pickup: { address: "Dubai Marina Mall, Dubai Marina, Dubai", latitude: 25.0765, longitude: 55.1404 },
    dropoff: { address: "Marina Plaza, Dubai Marina, Dubai", latitude: 25.0921, longitude: 55.1561 },
  },
  {
    pickup: { address: "City Walk, Al Wasl, Dubai", latitude: 25.2069, longitude: 55.2619 },
    dropoff: { address: "Gate Avenue, DIFC, Dubai", latitude: 25.2125, longitude: 55.2817 },
  },
  {
    pickup: { address: "Al Barsha 1, near Mall of the Emirates, Dubai", latitude: 25.1181, longitude: 55.2006 },
    dropoff: { address: "Cluster D, Jumeirah Lake Towers, Dubai", latitude: 25.0693, longitude: 55.1413 },
  },
];

/** How long the fake operations team takes to approve new documents. */
const REVIEW_DELAY_MS = 30_000;

export const driverApi = {
  /** Open requests: orders still looking for a rider. */
  async getRequests() {
    await delay(300);
    releaseDueScheduled();
    return clone(jobs().filter((o) => o.status === "finding-rider"));
  },
  /** Every order this driver has been assigned (active + history). */
  async getMyJobs(phone: string) {
    await delay(300);
    return clone(jobs().filter((o) => isMine(o, { phone })));
  },
  async getJob(id: string) {
    await delay(250);
    return clone(findJob(id));
  },
  async acceptJob(id: string, me: DriverIdentity) {
    await delay(600);
    const job = findJob(id);
    if (job.status !== "finding-rider") throw new Error("taken");
    const rider: Rider = {
      name: me.name,
      initials: initials(me.name),
      rating: 4.9,
      vehicle: me.vehicle === "car" ? "Car" : "Motorcycle",
      plate: me.plate || "—",
      phone: me.phone,
    };
    const now = new Date().toISOString();
    job.rider = rider;
    job.status = "rider-assigned";
    job.acceptedAt = now;
    stampTimeline(job, "rider", 1);
    mockPushNotification({
      title: `${me.name} is heading to you`,
      body: `${job.code} · Your rider is assigned. Pickup in 10–15 min.`,
      kind: "rider",
      orderId: job.id,
      meta: { code: job.code, name: me.name.split(" ")[0] },
    });
    await saveMockDb();
    return clone(job);
  },
  async markArrived(id: string, at: "pickup" | "dropoff") {
    await delay(300);
    const job = findJob(id);
    if (at === "pickup") job.arrivedPickupAt = new Date().toISOString();
    else job.arrivedDropoffAt = new Date().toISOString();
    await saveMockDb();
    return clone(job);
  },
  async pickUp(id: string) {
    await delay(500);
    const job = findJob(id);
    if (job.status === "cancelled") throw new Error("cancelled");
    job.status = "picked-up";
    job.pickedUpAt = new Date().toISOString();
    stampTimeline(job, "picked", 2);
    mockPushNotification({
      title: "Your parcel is on its way",
      body: `${job.code} · Picked up. Delivery in ${job.etaMinutes[0]}–${job.etaMinutes[1]} min.`,
      kind: "picked-up",
      orderId: job.id,
      meta: { code: job.code },
    });
    await saveMockDb();
    return clone(job);
  },
  async deliver(id: string) {
    await delay(600);
    const job = findJob(id);
    if (job.status === "cancelled") throw new Error("cancelled");
    const now = new Date().toISOString();
    job.status = "delivered";
    job.deliveredAt = now;
    stampTimeline(job, "delivered", 3);
    mockPushNotification({
      title: "Delivered, safe and sound",
      body: `${job.code} was handed over to ${job.dropoffs[0]?.contactName ?? "the receiver"}.`,
      kind: "delivered",
      orderId: job.id,
      meta: { code: job.code, name: job.dropoffs[0]?.contactName },
    });
    // Loyalty: the customer earns 1 point per AED of the order total.
    const earned = Math.floor(job.total * POINTS_EARNED_PER_AED);
    if (earned > 0) {
      mockDb.loyalty.points += earned;
      mockDb.loyalty.history.unshift({ id: `h${Date.now()}`, kind: "earned", date: now, points: earned, orderCode: job.code });
    }
    await saveMockDb();
    return clone(job);
  },
  /** Dev helper: adds a request so the driver flow can be tried without placing an order as a customer. */
  async createDemoRequest() {
    await delay(300);
    const id = String(Math.max(10500, ...mockDb.orders.map((o) => Number(o.id) || 0)) + 1);
    const t = new Date();
    const demo = DEMO_ROUTES[Math.floor(Math.random() * DEMO_ROUTES.length)];
    const vehicle: Vehicle = Math.random() > 0.5 ? "motorcycle" : "car";
    const q = quoteRoute(demo.pickup, demo.dropoff, vehicle, "standard");
    const order: DriverJob = {
      id,
      code: `#APX-${id}`,
      flow: "send",
      status: "finding-rider",
      createdAt: t.toISOString(),
      pickup: { ...demo.pickup, contactName: "Sara Khalid", contactPhone: "+971 50 111 2233" },
      dropoffs: [{ ...demo.dropoff, contactName: "Omar Hassan", contactPhone: "+971 55 444 5566", notes: "Call on arrival." }],
      packageSize: "Small box",
      contents: "Documents",
      vehicle,
      speed: "standard",
      distanceKm: q.distanceKm,
      etaMinutes: q.etaMinutes,
      fee: q.fee,
      tip: 0,
      discount: 0,
      total: q.fee,
      paymentMethod: "cash",
      transactionId: `TXN${Math.floor(100000 + Math.random() * 899999)}`,
      paidAt: t.toISOString(),
      timeline: [
        { label: "Order confirmed", time: hhmm(t) },
        { label: "Rider assigned", time: null },
        { label: "Picked up", time: null },
        { label: "Delivered", time: null },
      ],
    };
    mockDb.orders.unshift(order);
    await saveMockDb();
    return clone(order);
  },
  /** Live position from the rider's phone, attached to the job so the customer can follow it. */
  async updateLocation(id: string, location: { latitude: number; longitude: number }) {
    await mockReady();
    const job = jobs().find((o) => o.id === id);
    if (!job || (job.status !== "rider-assigned" && job.status !== "picked-up")) return null;
    job.riderLocation = { ...location, at: new Date().toISOString() };
    await saveMockDb();
    return job.riderLocation;
  },

  // ---- documents ----
  /**
   * The driver's documents and review status. Drivers with no record signed up before documents were
   * required: they count as approved so existing accounts keep working.
   */
  async getDocuments(phone: string): Promise<DriverDocuments | null> {
    await delay(250);
    const docs = mockDb.driverDocs[digits(phone)];
    if (!docs) return null;
    // Fake operations review: approve ~30 s after submission. With the real API the dashboard does this.
    if (docs.status === "pending" && Date.now() - new Date(docs.submittedAt).getTime() >= REVIEW_DELAY_MS) {
      docs.status = "approved";
      docs.reviewedAt = new Date().toISOString();
      await saveMockDb();
    }
    return clone(docs);
  },
  async submitDocuments(phone: string, input: DriverDocumentsInput) {
    await delay(700);
    const docs: DriverDocuments = { ...input, status: "pending", submittedAt: new Date().toISOString() };
    mockDb.driverDocs[digits(phone)] = docs;
    await saveMockDb();
    return clone(docs);
  },
};

// ---------- query keys ----------
export const driverKeys = {
  all: ["driver"] as const,
  requests: ["driver", "requests"] as const,
  myJobs: (phone: string) => ["driver", "jobs", phone] as const,
  job: (id: string) => ["driver", "job", id] as const,
  documents: (phone: string) => ["driver", "documents", phone] as const,
};

// ---------- hooks ----------
/** Open requests. Refetches every 10 s while the driver is online and the requests screen is in view. */
export const useJobRequests = (online: boolean, focused = true) =>
  useQuery({
    queryKey: driverKeys.requests,
    queryFn: driverApi.getRequests,
    enabled: online,
    staleTime: 0,
    refetchInterval: online && focused ? 10_000 : false,
  });

export const useMyJobs = (phone: string | undefined) =>
  useQuery({ queryKey: driverKeys.myJobs(phone ?? ""), queryFn: () => driverApi.getMyJobs(phone!), enabled: !!phone, staleTime: 0 });

export const useDriverJob = (id: string | null | undefined) =>
  useQuery({ queryKey: driverKeys.job(id ?? ""), queryFn: () => driverApi.getJob(id!), enabled: !!id, staleTime: 0 });

/** After any driver change: refresh the driver lists AND the customer's orders / notifications. */
function useRefreshAll() {
  const qc = useQueryClient();
  return (job?: DriverJob) => {
    if (job) {
      qc.setQueryData(driverKeys.job(job.id), job);
      qc.invalidateQueries({ queryKey: queryKeys.order(job.id) });
    }
    qc.invalidateQueries({ queryKey: driverKeys.all });
    qc.invalidateQueries({ queryKey: queryKeys.orders });
    qc.invalidateQueries({ queryKey: queryKeys.notifications });
  };
}

export const useAcceptJob = () => {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (v: { id: string; me: DriverIdentity }) => driverApi.acceptJob(v.id, v.me),
    onSuccess: (job) => refresh(job),
    onError: () => refresh(),
  });
};

export type JobStep = "arrive-pickup" | "pick-up" | "arrive-dropoff" | "deliver";

/** Advances an active job one step. */
export const useAdvanceJob = () => {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, step }: { id: string; step: JobStep }) => {
      switch (step) {
        case "arrive-pickup":
          return driverApi.markArrived(id, "pickup");
        case "pick-up":
          return driverApi.pickUp(id);
        case "arrive-dropoff":
          return driverApi.markArrived(id, "dropoff");
        case "deliver":
          return driverApi.deliver(id);
      }
    },
    onSuccess: (job) => refresh(job),
    onError: () => refresh(),
  });
};

export const useCreateDemoRequest = () => {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: driverApi.createDemoRequest, onSuccess: (job) => refresh(job) });
};

/** Which step an active job is at (the next button to show). null = finished / not actionable. */
export function nextStep(job: DriverJob): JobStep | null {
  if (job.status === "rider-assigned") return job.arrivedPickupAt ? "pick-up" : "arrive-pickup";
  if (job.status === "picked-up") return job.arrivedDropoffAt ? "deliver" : "arrive-dropoff";
  return null;
}

// ---------- documents ----------

/** The signed-in driver's documents. Polls every 5 s while they are under review. */
export const useDriverDocuments = (phone: string | undefined) =>
  useQuery({
    queryKey: driverKeys.documents(phone ?? ""),
    queryFn: () => driverApi.getDocuments(phone!),
    enabled: !!phone,
    staleTime: 0,
    refetchInterval: (q) => (q.state.data?.status === "pending" ? 5_000 : false),
  });

export const useSubmitDocuments = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { phone: string; documents: DriverDocumentsInput }) => driverApi.submitDocuments(v.phone, v.documents),
    onSuccess: (docs, v) => qc.setQueryData(driverKeys.documents(v.phone), docs),
  });
};

/** Approved (or a driver from before documents were required) → may go online. */
export const canWork = (docs: DriverDocuments | null | undefined) => !docs || docs.status === "approved";
