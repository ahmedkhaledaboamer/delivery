import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mockApi, type ValidatePromoInput } from "./mock";
import type { AddAddressInput, CreateOrderInput, CreateTicketInput, Notification, Order, Profile, Ticket } from "./types";

export const queryKeys = {
  orders: ["orders"] as const,
  order: (id: string) => ["orders", id] as const,
  profile: ["profile"] as const,
  notifications: ["notifications"] as const,
  wallet: ["wallet"] as const,
  loyalty: ["loyalty"] as const,
  tickets: ["tickets"] as const,
  ticket: (id: string) => ["tickets", id] as const,
};

/** How often an open tracking / ticket screen refreshes. */
const LIVE_MS = 5_000;
const LIVE_STATUSES: Order["status"][] = ["finding-rider", "rider-assigned", "picked-up"];

// ---------- auth ----------
export const useSendOtp = () => useMutation({ mutationFn: (phone: string) => mockApi.sendOtp(phone) });

export const useVerifyOtp = () =>
  useMutation({ mutationFn: (v: { phone: string; code: string }) => mockApi.verifyOtp(v.phone, v.code) });

/** Deletes the account on the server, then forgets every cached answer. */
export const useDeleteAccount = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: mockApi.deleteAccount, onSuccess: () => qc.clear() });
};

// ---------- orders ----------
export const useOrders = () => useQuery({ queryKey: queryKeys.orders, queryFn: mockApi.getOrders });

/**
 * One order. With `live`, refreshes every 5 s while the order is still on its way
 * (pass the screen's focus state so it stops in the background).
 */
export const useOrder = (id: string | undefined, opts?: { live?: boolean }) =>
  useQuery({
    queryKey: queryKeys.order(id ?? ""),
    queryFn: () => mockApi.getOrder(id!),
    enabled: !!id,
    refetchInterval: (q) => (opts?.live && q.state.data && LIVE_STATUSES.includes(q.state.data.status) ? LIVE_MS : false),
  });

export const useCreateOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => mockApi.createOrder(input),
    onSuccess: (order) => {
      qc.setQueryData(queryKeys.order(order.id), order);
      qc.invalidateQueries({ queryKey: queryKeys.orders });
      qc.invalidateQueries({ queryKey: queryKeys.notifications });
      qc.invalidateQueries({ queryKey: queryKeys.wallet });
      qc.invalidateQueries({ queryKey: queryKeys.loyalty });
    },
  });
};

/** Server-side promo check for the current basket (throws PromoError). */
export const useValidatePromo = () => useMutation({ mutationFn: (input: ValidatePromoInput) => mockApi.validatePromo(input) });

export const useCancelOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) => mockApi.cancelOrder(v.id, v.reason),
    onSuccess: (order) => {
      qc.setQueryData(queryKeys.order(order.id), order);
      qc.invalidateQueries({ queryKey: queryKeys.orders });
      qc.invalidateQueries({ queryKey: queryKeys.wallet });
      qc.invalidateQueries({ queryKey: queryKeys.loyalty });
    },
  });
};

export const useRateOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; rating: number; comment: string }) => mockApi.rateOrder(v.id, v.rating, v.comment),
    onSuccess: (order) => qc.setQueryData(queryKeys.order(order.id), order),
  });
};

// ---------- profile ----------
export const useProfile = () => useQuery({ queryKey: queryKeys.profile, queryFn: mockApi.getProfile });

export const useUpdateProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Pick<Profile, "name" | "email" | "phone" | "avatar">>) => mockApi.updateProfile(patch),
    onSuccess: (profile) => qc.setQueryData(queryKeys.profile, profile),
  });
};

export const useAddAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AddAddressInput) => mockApi.addAddress(input),
    onSuccess: (profile) => qc.setQueryData(queryKeys.profile, profile),
  });
};

export const useRemoveAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => mockApi.removeAddress(id),
    onSuccess: (profile) => qc.setQueryData(queryKeys.profile, profile),
  });
};

// ---------- notifications / wallet / loyalty / support ----------
/** In-app notifications. `poll` (ms) keeps checking for new ones, e.g. to show them as phone notifications. */
export const useNotifications = (poll?: number | false) =>
  useQuery({ queryKey: queryKeys.notifications, queryFn: mockApi.getNotifications, refetchInterval: poll || false });

/** True when at least one notification is unread — drives the dot on the bell icon. */
export const useHasUnreadNotifications = () => {
  const { data } = useNotifications();
  return !!data?.some((n) => !n.read);
};

/** Marks one notification read; updates the list immediately so the unread dot disappears on tap. */
export const useMarkNotificationRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => mockApi.markNotificationRead(id),
    onMutate: (id) => {
      qc.setQueryData<Notification[]>(queryKeys.notifications, (list) => list?.map((n) => (n.id === id ? { ...n, read: true } : n)));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
};

export const useMarkAllNotificationsRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: mockApi.markAllNotificationsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
};

export const useWallet = () => useQuery({ queryKey: queryKeys.wallet, queryFn: mockApi.getWallet });

export const useLoyalty = () => useQuery({ queryKey: queryKeys.loyalty, queryFn: mockApi.getLoyalty });

export const useRedeemReward = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rewardId: string) => mockApi.redeemReward(rewardId),
    onSuccess: (loyalty) => qc.setQueryData(queryKeys.loyalty, loyalty),
  });
};

export const useTickets = () => useQuery({ queryKey: queryKeys.tickets, queryFn: mockApi.getTickets });

/** One ticket with its conversation. With `live`, refreshes every 5 s so support's replies show up. */
export const useTicket = (id: string | undefined, opts?: { live?: boolean }) =>
  useQuery({
    queryKey: queryKeys.ticket(id ?? ""),
    queryFn: () => mockApi.getTicket(id!),
    enabled: !!id,
    refetchInterval: (q) => (opts?.live && q.state.data?.status !== "closed" ? LIVE_MS : false),
  });

export const useCreateTicket = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTicketInput) => mockApi.createTicket(input),
    onSuccess: (ticket) => {
      qc.setQueryData(queryKeys.ticket(ticket.id), ticket);
      qc.invalidateQueries({ queryKey: queryKeys.tickets });
    },
  });
};

export const useReplyToTicket = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; body: string }) => mockApi.replyToTicket(v.id, v.body),
    onSuccess: (ticket: Ticket) => {
      qc.setQueryData(queryKeys.ticket(ticket.id), ticket);
      qc.invalidateQueries({ queryKey: queryKeys.tickets, exact: true });
    },
  });
};
