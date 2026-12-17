import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { RadioDot, Text } from "@/components/ui";
import { useProfile, useWallet } from "@/api/hooks";
import { colors } from "@/constants/theme";
import { formatAED } from "@/lib/format";
import { useT, type TFunction } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store";
import { setPaymentMethod, type DraftPaymentMethod } from "@/store/slices/deliverySlice";
import type { PaymentMethod } from "@/api/types";

/** Short label for a payment method ("Cash", "Card", "Wallet"). */
export const paymentMethodLabel = (t: TFunction, m: PaymentMethod) =>
  t(m === "card" ? "payment.card" : m === "wallet" ? "payment.wallet" : "payment.cash");

/** Footer button text that says what happens on tap. */
export function payButtonTitle(t: TFunction, method: DraftPaymentMethod, total: number) {
  if (method === "cash") return t("payment.placeOrder");
  if (method === "wallet") return t("payment.payFromWallet", { amount: formatAED(total) });
  return t("payment.payAmount", { amount: formatAED(total) });
}

function Option({
  icon,
  title,
  subtitle,
  selected,
  disabled,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`mb-2 flex-row items-center gap-3 rounded-2xl border px-3 py-3 ${
        selected ? "border-brand bg-brand-lighter" : "border-line bg-white"
      } ${disabled ? "opacity-50" : "active:opacity-80"}`}
    >
      <View className="h-9 w-9 items-center justify-center rounded-lg bg-brand-light">
        <Ionicons name={icon} size={18} color={colors.brand} />
      </View>
      <View className="flex-1">
        <Text className="font-inter-semibold text-sm">{title}</Text>
        <Text className="mt-0.5 text-[11px] text-muted">{subtitle}</Text>
      </View>
      <RadioDot selected={selected} />
    </Pressable>
  );
}

/**
 * Cash on delivery / saved card / wallet. The wallet is only selectable when its balance covers the total.
 * TODO(payments): the card option charges the saved card through the payment gateway once it is connected;
 * adding a new card happens in the gateway's own secure form — card numbers never pass through the app.
 */
export function PaymentMethodPicker({ total, cashHint }: { total: number; cashHint?: string }) {
  const t = useT();
  const dispatch = useAppDispatch();
  const method = useAppSelector((s) => s.delivery.paymentMethod);
  const wallet = useWallet();
  const profile = useProfile();
  const card = profile.data?.cards[0];
  const balance = wallet.data?.balance ?? 0;
  const walletOk = !!wallet.data && balance >= total;

  // If the total grows past the wallet balance (or the card disappears), fall back to cash.
  useEffect(() => {
    if ((method === "wallet" && wallet.data && !walletOk) || (method === "card" && profile.data && !card)) {
      dispatch(setPaymentMethod("cash"));
    }
  }, [method, wallet.data, walletOk, profile.data, card, dispatch]);

  return (
    <View>
      <Text className="mb-2 font-inter-semibold text-sm">{t("payment.payWith")}</Text>
      <Option
        icon="cash-outline"
        title={t("payment.cashOnDelivery")}
        subtitle={cashHint ?? t("payment.cashHint")}
        selected={method === "cash"}
        onPress={() => dispatch(setPaymentMethod("cash"))}
      />
      {card && (
        <Option
          icon="card-outline"
          title={t("payment.cardLine", { brand: card.brand === "visa" ? "Visa" : "Mastercard", last4: card.last4 })}
          subtitle={t("payment.cardHint", { expiry: card.expiry })}
          selected={method === "card"}
          onPress={() => dispatch(setPaymentMethod("card"))}
        />
      )}
      <Option
        icon="wallet-outline"
        title={t("payment.walletLine")}
        subtitle={
          wallet.data
            ? walletOk
              ? t("payment.walletBalance", { amount: formatAED(balance) })
              : t("payment.walletTooLow", { amount: formatAED(balance) })
            : t("payment.walletLoading")
        }
        selected={method === "wallet"}
        disabled={!walletOk}
        onPress={() => dispatch(setPaymentMethod("wallet"))}
      />
    </View>
  );
}
