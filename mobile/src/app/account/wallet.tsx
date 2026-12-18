import { ImageBackground, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Header, Screen, StaticTabBar, Text, VirtualList } from "@/components/ui";
import { QueryState } from "@/components/account";
import { useWallet } from "@/api/hooks";
import type { WalletTransaction, WalletTransactionKind } from "@/api/types";
import { formatDate, formatSignedAED, formatTime } from "@/lib/format";
import { colors } from "@/constants/theme";
import { images } from "@/constants/images";
import { useT } from "@/i18n";

const TX_ICON: Record<WalletTransactionKind, keyof typeof Ionicons.glyphMap> = {
  topup: "add-circle-outline",
  payment: "cube-outline",
  refund: "arrow-undo-outline",
  "cancellation-fee": "close-circle-outline",
};

const cardShadow = { shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 };

function TransactionRow({ tx }: { tx: WalletTransaction }) {
  const t = useT();
  return (
    <View className="mx-5 mb-3 flex-row items-center gap-3 rounded-xl border border-line bg-white px-3 py-3" style={cardShadow}>
      <View className="h-8 w-8 items-center justify-center rounded-lg bg-brand-lighter">
        <Ionicons name={TX_ICON[tx.kind] ?? "cube-outline"} size={17} color={colors.brandDark} />
      </View>
      <View className="flex-1">
        <Text className="font-inter-semibold text-[13px]">
          {t(`account.tx_${tx.kind}`)}
          {tx.orderCode ? ` · \u2066${tx.orderCode}\u2069` : ""}
        </Text>
        <Text className="mt-0.5 text-[10px] text-muted">
          {formatDate(tx.date)} · {formatTime(tx.date)}
        </Text>
      </View>
      <Text className={`font-inter-semibold text-xs ${tx.amount < 0 ? "text-ink" : "text-brand"}`}>{formatSignedAED(tx.amount)}</Text>
    </View>
  );
}

/** My Wallet — matches the wallet design, in APEX AORA colours. */
export default function WalletScreen() {
  const t = useT();
  const wallet = useWallet();

  const header = (
    <>
      <Header inlineTitle={t("account.myWallet")} actions />
      <QueryState isLoading={wallet.isLoading} error={wallet.error}>
        {wallet.data && (
          <View className="px-5 pt-2">
            <ImageBackground
              source={images.walletCardBg}
              resizeMode="cover"
              imageStyle={{ borderRadius: 18 }}
              style={{ aspectRatio: 2.2, borderRadius: 18, paddingHorizontal: 18, justifyContent: "center", overflow: "hidden" }}
            >
              <View className="w-3/5">
                <Text className="text-sm text-white opacity-90">{t("account.availableBalance")}</Text>
                <Text className="mt-1 font-inter-bold text-[28px] text-white">{t("common.aed", { amount: wallet.data.balance.toLocaleString("en-US") })}</Text>
              </View>
            </ImageBackground>

            <Text className="mb-3 mt-6 font-inter-bold text-lg">{t("account.historyOrders")}</Text>
            {wallet.data.transactions.length === 0 && <Text className="py-6 text-center text-sm text-muted">{t("account.noTransactions")}</Text>}
          </View>
        )}
      </QueryState>
    </>
  );

  return (
    <Screen scroll={false} footer={<StaticTabBar active="profile" />}>
      <VirtualList
        data={wallet.data?.transactions ?? []}
        keyExtractor={(tx) => tx.id}
        renderItem={({ item }) => <TransactionRow tx={item} />}
        ListHeaderComponent={header}
      />
    </Screen>
  );
}
