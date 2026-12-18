import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, TextInput, View } from "react-native";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button, DirIcon, Header, InfoBanner, Screen, Text } from "@/components/ui";
import { QueryState } from "@/components/account";
import { issueLabel, TicketStatusChip } from "@/components/account/tickets";
import { useReplyToTicket, useTicket } from "@/api/hooks";
import type { TicketMessage } from "@/api/types";
import { colors } from "@/constants/theme";
import { formatDayLabel, formatTime } from "@/lib/format";
import { useT } from "@/i18n";

const MAX_REPLY = 500;

function Bubble({ m }: { m: TicketMessage }) {
  const mine = m.from === "customer";
  return (
    <View className={`mb-3 max-w-[85%] ${mine ? "self-end" : "self-start"}`}>
      {!mine && <Text className="mb-1 font-inter-semibold text-[11px] text-brand-dark">{m.author}</Text>}
      <View
        className={`rounded-2xl px-3.5 py-2.5 ${mine ? "bg-brand" : "border border-line bg-white"}`}
        style={mine ? { borderBottomEndRadius: 6 } : { borderBottomStartRadius: 6 }}
      >
        <Text className={`text-sm leading-5 ${mine ? "text-white" : "text-ink"}`}>{m.body}</Text>
      </View>
      <Text className={`mt-1 text-[10px] text-muted ${mine ? "self-end" : "self-start"}`}>{formatTime(m.at)}</Text>
    </View>
  );
}

/** One support ticket: the conversation with the support team and a reply box. */
export default function TicketScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  // Live while open, so support's answer appears without leaving the screen.
  const focused = useIsFocused();
  const ticket = useTicket(id, { live: focused });
  const reply = useReplyToTicket();
  const [text, setText] = useState("");

  const tk = ticket.data;
  const closed = tk?.status === "closed";
  const canSend = text.trim().length > 0 && !reply.isPending;

  const send = () => {
    if (!tk || !canSend) return;
    reply.mutate(
      { id: tk.id, body: text.trim() },
      {
        onSuccess: () => setText(""),
        onError: (e) => Alert.alert(t("account.couldntSend"), e instanceof Error ? e.message : t("account.tryAgain")),
      },
    );
  };

  const footer = !tk ? undefined : closed ? (
    <Button title={t("account.createNewTicket")} variant="outline" icon="add" onPress={() => router.replace("/account/new-ticket")} />
  ) : (
    <View className="flex-row items-end gap-2">
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t("account.replyPlaceholder")}
        placeholderTextColor={colors.muted}
        multiline
        maxLength={MAX_REPLY}
        accessibilityLabel={t("account.replyPlaceholder")}
        className="max-h-28 min-h-[48px] flex-1 rounded-2xl border border-line bg-white px-4 py-3 font-inter text-sm text-ink"
        style={{ textAlignVertical: "top" }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("account.sendReply")}
        accessibilityState={{ disabled: !canSend }}
        disabled={!canSend}
        onPress={send}
        className={`h-12 w-12 items-center justify-center rounded-full bg-brand ${canSend ? "active:opacity-80" : "opacity-40"}`}
      >
        {reply.isPending ? <ActivityIndicator color={colors.white} /> : <DirIcon name="send" size={18} color={colors.white} />}
      </Pressable>
    </View>
  );

  return (
    <Screen footer={footer}>
      <Header inlineTitle={tk ? tk.code : t("account.supportTickets")} actions />
      <QueryState isLoading={ticket.isLoading} error={ticket.error}>
        {tk && (
          <View className="px-5 pt-2">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text className="font-inter-bold text-xl">{issueLabel(t, tk.title)}</Text>
                <Text className="mt-1 text-xs text-muted">
                  {tk.orderCode ? `⁦${tk.orderCode}⁩ · ` : ""}
                  {t("account.openedOn", { date: formatDayLabel(tk.createdAt) })}
                </Text>
              </View>
              <TicketStatusChip status={tk.status} />
            </View>

            {tk.status === "in-progress" && tk.messages[tk.messages.length - 1]?.from === "customer" && (
              <InfoBanner className="mt-4" icon="time-outline">
                {t("account.waitingForSupport")}
              </InfoBanner>
            )}
            {closed && (
              <InfoBanner className="mt-4" icon="lock-closed-outline">
                {t("account.ticketClosedBody")}
              </InfoBanner>
            )}

            <View className="mt-5">
              {tk.messages.map((m) => (
                <Bubble key={m.id} m={m} />
              ))}
            </View>

            {tk.status === "resolved" && (
              <View className="mt-2 flex-row items-center gap-2">
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.brand} />
                <Text className="flex-1 text-xs text-body">{t("account.resolvedHint")}</Text>
              </View>
            )}
          </View>
        )}
      </QueryState>
    </Screen>
  );
}
