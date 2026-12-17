import { useMemo, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Button, Header, PageTitle, Screen, SegmentedTabs, Text, VirtualList } from "@/components/ui";
import { QueryState } from "@/components/account";
import { TicketRow } from "@/components/account/tickets";
import { useTickets } from "@/api/hooks";
import { useT } from "@/i18n";

type Filter = "open" | "all";

/** Every support ticket, newest activity first. */
export default function TicketsScreen() {
  const t = useT();
  const tickets = useTickets();
  const [filter, setFilter] = useState<Filter>("open");

  const list = useMemo(
    () => (tickets.data ?? []).filter((tk) => filter === "all" || tk.status === "in-progress"),
    [tickets.data, filter],
  );
  const openCount = (tickets.data ?? []).filter((tk) => tk.status === "in-progress").length;

  const header = (
    <>
      <Header actions />
      <PageTitle title={t("account.myTickets")} />
      <View className="px-5">
        <Text className="text-sm text-body">{t("account.ticketsSub")}</Text>
        <View className="mb-4 mt-4">
          <SegmentedTabs<Filter>
            variant="solid"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "open", label: t("account.ticketsOpen", { n: openCount }) },
              { value: "all", label: t("account.ticketsAll") },
            ]}
          />
        </View>
      </View>
    </>
  );

  return (
    <Screen
      scroll={false}
      footer={<Button title={t("account.createNewTicket")} icon="add" onPress={() => router.push("/account/new-ticket")} />}
    >
      <VirtualList
        data={tickets.isLoading || tickets.error ? [] : list}
        keyExtractor={(tk) => tk.id}
        renderItem={({ item }) => (
          <View className="px-5">
            <TicketRow ticket={item} />
          </View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View className="px-5">
            <QueryState isLoading={tickets.isLoading} error={tickets.error}>
              <Text className="py-10 text-center text-sm text-muted">
                {filter === "open" ? t("account.noOpenTickets") : t("account.noTickets")}
              </Text>
            </QueryState>
          </View>
        }
      />
    </Screen>
  );
}
