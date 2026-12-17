import { Pressable, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { DirIcon, Text } from "@/components/ui";
import type { Ticket, TicketStatus } from "@/api/types";
import { colors } from "@/constants/theme";
import { formatRelative } from "@/lib/format";
import { useT, type TFunction } from "@/i18n";

type IconName = keyof typeof Ionicons.glyphMap;

/** `value` is what's sent to the API (stable English); `labelKey` is what's shown. */
export const ISSUE_TYPES: { value: string; labelKey: string }[] = [
  { value: "Order Issue", labelKey: "account.issueOrder" },
  { value: "Payment & Refund", labelKey: "account.issuePayment" },
  { value: "Account Issue", labelKey: "account.issueAccount" },
  { value: "App & Technical", labelKey: "account.issueTechnical" },
  { value: "Rider Behaviour", labelKey: "account.issueRider" },
  { value: "Other", labelKey: "account.issueOther" },
];

/** Ticket title (an issue type value) in the app language. */
export const issueLabel = (t: TFunction, value: string) => {
  const it = ISSUE_TYPES.find((i) => i.value === value);
  return it ? t(it.labelKey) : value;
};

export const TICKET_STATUS: Record<TicketStatus, { labelKey: string; icon: IconName; bg: string; text: string; color: string }> = {
  "in-progress": { labelKey: "account.statusInProgress", icon: "time-outline", bg: "bg-[#E0F2FE]", text: "text-[#0369A1]", color: "#0369A1" },
  resolved: { labelKey: "account.statusResolved", icon: "checkmark-circle-outline", bg: "bg-brand-light", text: "text-brand-dark", color: colors.brandDark },
  closed: { labelKey: "account.statusClosed", icon: "close-circle-outline", bg: "bg-gray-100", text: "text-body", color: colors.body },
};

export const TICKET_CATEGORY_ICON: Record<Ticket["category"], IconName> = {
  order: "cube-outline",
  payment: "card-outline",
  account: "person-outline",
  technical: "help-circle-outline",
};

const cardShadow = { shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 };

export function TicketStatusChip({ status }: { status: TicketStatus }) {
  const t = useT();
  const s = TICKET_STATUS[status];
  return (
    <View className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${s.bg}`}>
      <Ionicons name={s.icon} size={11} color={s.color} />
      <Text className={`font-inter-medium text-[10px] ${s.text}`}>{t(s.labelKey)}</Text>
    </View>
  );
}

/** One ticket in a list; opens the conversation. */
export function TicketRow({ ticket }: { ticket: Ticket }) {
  const t = useT();
  const last = ticket.messages[ticket.messages.length - 1];
  const waitingOnUs = last?.from === "customer";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/account/ticket/${ticket.id}`)}
      className="mb-2.5 flex-row items-center gap-3 rounded-xl border border-line bg-white px-3 py-3 active:opacity-80"
      style={cardShadow}
    >
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-brand-lighter">
        <Ionicons name={TICKET_CATEGORY_ICON[ticket.category]} size={19} color={colors.brandDark} />
      </View>
      <View className="flex-1">
        <Text className="font-inter-semibold text-sm">{issueLabel(t, ticket.title)}</Text>
        <Text className="mt-0.5 text-[10px] text-muted" numberOfLines={1}>
          {`⁦${ticket.code}⁩`}
          {ticket.orderCode ? ` · ⁦${ticket.orderCode}⁩` : ""} · {formatRelative(ticket.updatedAt)}
        </Text>
        {!!last && (
          <Text className="mt-0.5 text-[11px] text-body" numberOfLines={1}>
            {waitingOnUs ? t("account.youWrote", { text: last.body }) : last.body}
          </Text>
        )}
      </View>
      <TicketStatusChip status={ticket.status} />
      <DirIcon name="chevron-forward" size={16} color={colors.body} />
    </Pressable>
  );
}
