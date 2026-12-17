import { useMemo, useState } from "react";
import { Image, RefreshControl, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button, InfoBanner, SectionLabel, SegmentedTabs, TAB_BAR_SPACE, Text, VirtualList } from "@/components/ui";
import { AccountHeader } from "@/components/account";
import { OrderCard, ScheduledOrderRow } from "@/components/orders/OrderCard";
import { dayMonth, isActive, QueryState } from "@/components/orders/status";
import { useT, type TFunction } from "@/i18n";
import { useOrders } from "@/api/hooks";
import { colors } from "@/constants/theme";
import { images } from "@/constants/images";
import type { Order } from "@/api/types";

type Tab = "active" | "past";

/** One line of the virtualized list (the screen used to render every order at once). */
type Row =
  | { kind: "label"; key: string; label: string; spaced?: boolean }
  | { kind: "order"; key: string; order: Order }
  | { kind: "scheduled"; key: string; order: Order }
  | { kind: "note"; key: string; text: string }
  | { kind: "hint"; key: string; text: string };

/** "Today · 3 November" / "Yesterday · 2 November" / "1 November 2026" (language-aware) */
function dayLabel(iso: string, t: TFunction) {
  const d = new Date(iso);
  const base = dayMonth(iso, true);
  if (d.toDateString() === new Date().toDateString()) return t("orders.todayDot", { date: base });
  if (d.toDateString() === new Date(Date.now() - 86_400_000).toDateString()) return t("orders.yesterdayDot", { date: base });
  return `${base} ${d.getFullYear()}`;
}

function groupRows(orders: Order[], t: TFunction): Row[] {
  const rows: Row[] = [];
  for (const g of groupByDay(orders, t)) {
    rows.push({ kind: "label", key: `day:${g.label}`, label: g.label });
    for (const o of g.orders) rows.push({ kind: "order", key: o.id, order: o });
  }
  return rows;
}

function renderRow({ item }: { item: Row }) {
  return (
    <View className="px-5">
      {item.kind === "label" ? (
        <SectionLabel className={item.spaced ? "mt-2" : ""}>{item.label}</SectionLabel>
      ) : item.kind === "order" ? (
        <OrderCard order={item.order} />
      ) : item.kind === "scheduled" ? (
        <ScheduledOrderRow order={item.order} />
      ) : item.kind === "note" ? (
        <Text className="py-8 text-center text-sm text-body">{item.text}</Text>
      ) : (
        <InfoBanner className="mt-2">{item.text}</InfoBanner>
      )}
    </View>
  );
}

function groupByDay(orders: Order[], t: TFunction) {
  const groups: { label: string; orders: Order[] }[] = [];
  for (const o of orders) {
    const label = dayLabel(o.createdAt, t);
    const g = groups.find((x) => x.label === label);
    if (g) g.orders.push(o);
    else groups.push({ label, orders: [o] });
  }
  return groups;
}

function EmptyState() {
  const t = useT();
  return (
    <View className="flex-1 items-center px-5 pt-10">
      <Image source={images.handsBox} resizeMode="contain" style={{ width: 220, height: 146 }} />
      <Text className="mt-5 font-inter-bold text-xl">{t("orders.emptyTitle")}</Text>
      <Text className="mt-2 px-6 text-center text-sm text-body">
        {t("orders.emptyBody")}
      </Text>
      <InfoBanner className="mt-6 w-full">{t("orders.emptyBanner")}</InfoBanner>
      <Button className="mt-6 w-full" title={t("orders.emptyCta")} onPress={() => router.push("/send/service")} />
    </View>
  );
}

export default function OrdersScreen() {
  const t = useT();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === "past" ? "past" : "active");
  // Opening the tab again with ?tab=past|active (e.g. from a notification) switches to that list.
  const [lastParam, setLastParam] = useState(params.tab);
  if (params.tab !== lastParam) {
    setLastParam(params.tab);
    if (params.tab === "past" || params.tab === "active") setTab(params.tab);
  }
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, error, refetch, isRefetching } = useOrders();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = data ?? [];
    if (!q) return all;
    return all.filter(
      (o) =>
        o.code.toLowerCase().includes(q) ||
        o.pickup.address.toLowerCase().includes(q) ||
        o.dropoffs.some((d) => d.address.toLowerCase().includes(q)),
    );
  }, [data, search]);

  const active = filtered.filter(isActive);
  const scheduled = filtered.filter((o) => o.status === "scheduled");
  const past = filtered.filter((o) => o.status === "delivered" || o.status === "cancelled");
  const activeCount = active.length + scheduled.length;
  const hasNoOrders = !isLoading && !isError && (data?.length ?? 0) === 0;

  const showList = !isLoading && !isError && !hasNoOrders;
  let rows: Row[] = [];
  if (showList && tab === "active") {
    rows = groupRows(active, t);
    if (scheduled.length > 0) {
      rows.push({ kind: "label", key: "scheduled", label: t("orders.scheduled"), spaced: true });
      for (const o of scheduled) rows.push({ kind: "scheduled", key: `s:${o.id}`, order: o });
    }
    if (activeCount === 0) rows.push({ kind: "note", key: "note", text: search ? t("orders.noActiveMatch") : t("orders.noActive") });
    rows.push({ kind: "hint", key: "hint", text: t("orders.pastHint") });
  } else if (showList) {
    rows = past.length === 0 ? [{ kind: "note", key: "note", text: search ? t("orders.noPastMatch") : t("orders.noPast") }] : groupRows(past, t);
  }

  const header = (
    <>
      <AccountHeader title={t("orders.myOrders")} subtitle={t("orders.myOrdersSubtitle")} onBack={() => router.navigate("/(tabs)")} />

      <View className="px-5">
        <View className="mt-5 h-12 flex-row items-center gap-2 rounded-xl border border-brand bg-white px-4">
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            placeholder={t("orders.searchPlaceholder")}
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            returnKeyType="search"
            className="flex-1 font-inter text-sm text-ink"
          />
          {!!search && <Ionicons name="close-circle" size={18} color={colors.muted} onPress={() => setSearch("")} accessibilityLabel={t("orders.clearSearch")} />}
        </View>

        <View className="mt-4">
          <SegmentedTabs<Tab>
            variant="solid"
            value={tab}
            onChange={setTab}
            options={[
              { value: "active", label: data ? t("orders.tabActiveCount", { n: activeCount }) : t("orders.tabActive") },
              { value: "past", label: t("orders.tabPast") },
            ]}
          />
        </View>
      </View>
      {showList && <View className="h-5" />}
    </>
  );

  return (
    <SafeAreaView edges={[]} className="flex-1 bg-white">
      <VirtualList
        className="flex-1"
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={renderRow}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading || isError ? <QueryState loading={isLoading} error={error} onRetry={() => void refetch()} /> : hasNoOrders ? <EmptyState /> : undefined
        }
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.brand} colors={[colors.brand]} />}
      />
    </SafeAreaView>
  );
}
