import { useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Card, DirIcon, Text } from "@/components/ui";
import { useT, type TFunction } from "@/i18n";
import { colors } from "@/constants/theme";
import { formatAED } from "@/lib/format";
import { useLoyalty, useOrders, useValidatePromo } from "@/api/hooks";
import { evaluatePromo, PromoError, type PromoErrorReason, type PromoResult } from "@/lib/promotions";
import { pointsDiscount, POINTS_PER_AED } from "@/lib/pricing";
import { useAppDispatch, useAppSelector } from "@/store";
import { shallowEqual } from "react-redux";
import { setPromoCode, setUseLoyaltyPoints } from "@/store/slices/deliverySlice";

/** What the basket costs before discounts. `deliveryFee` is what free delivery waives. */
export type Basket = { deliveryFee: number; subtotal: number };

/** Translated reason a promo code can't be used. */
export function promoErrorText(t: TFunction, reason: PromoErrorReason, minOrder?: number) {
  return t(`payment.promo_${reason}`, { amount: formatAED(minOrder ?? 0) });
}

/**
 * Discounts for the current draft, computed with the same rules the fake server applies when the
 * order is placed (src/lib/promotions.ts + pointsDiscount): promo first, then points on what is left.
 */
export function useDraftOffers({ deliveryFee, subtotal }: Basket) {
  const { promoCode, useLoyaltyPoints, speed, flow, scheduledFor } = useAppSelector(
    (s) => ({
      promoCode: s.delivery.promoCode,
      useLoyaltyPoints: s.delivery.useLoyaltyPoints,
      speed: s.delivery.speed,
      flow: s.delivery.flow,
      scheduledFor: s.delivery.scheduledFor,
    }),
    shallowEqual,
  );
  const orders = useOrders();
  const loyalty = useLoyalty();

  let promo: PromoResult | null = null;
  if (promoCode && orders.data && loyalty.data) {
    promo = evaluatePromo(promoCode, {
      deliveryFee,
      subtotal,
      speed,
      isFirstOrder: !orders.data.some((o) => o.status !== "cancelled" && o.flow !== "store"),
      tier: loyalty.data.tierKey ?? "silver",
      account: flow === "store" ? "store" : "customer",
      when: scheduledFor ? new Date(scheduledFor) : new Date(),
    });
  }
  const promoDiscount = promo?.ok ? promo.discount : 0;
  const availablePoints = loyalty.data?.points ?? 0;
  const points = useLoyaltyPoints ? pointsDiscount(availablePoints, subtotal - promoDiscount) : { amount: 0, points: 0 };
  return {
    promo,
    promoDiscount,
    points,
    availablePoints,
    discount: promoDiscount + points.amount,
  };
}

function Row({
  icon,
  title,
  subtitle,
  active,
  disabled,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      className={`flex-row items-center gap-3 rounded-xl bg-white px-3 py-3 ${disabled ? "opacity-50" : "active:opacity-70"}`}
    >
      <View className="h-9 w-9 items-center justify-center rounded-lg bg-brand-light">
        <Ionicons name={icon} size={18} color={colors.brand} />
      </View>
      <View className="flex-1">
        <Text className="font-inter-semibold text-sm">{title}</Text>
        <Text className="text-[11px] text-muted">{subtitle}</Text>
      </View>
      <DirIcon name={active ? "checkmark-circle" : "chevron-forward"} size={18} color={active ? colors.brand : colors.body} />
    </Pressable>
  );
}

/** "Offers & Rewards" block: promo code (checked by the server) + loyalty points + Total Discount. */
export function OffersRewards({ basket }: { basket: Basket }) {
  const t = useT();
  const dispatch = useAppDispatch();
  const { promoCode, useLoyaltyPoints, speed, flow, scheduledFor } = useAppSelector(
    (s) => ({
      promoCode: s.delivery.promoCode,
      useLoyaltyPoints: s.delivery.useLoyaltyPoints,
      speed: s.delivery.speed,
      flow: s.delivery.flow,
      scheduledFor: s.delivery.scheduledFor,
    }),
    shallowEqual,
  );
  const { promo, promoDiscount, points, availablePoints, discount } = useDraftOffers(basket);
  const validate = useValidatePromo();
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState(promoCode ?? "");
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    const value = code.trim();
    if (!value) return setError(t("payment.enterPromo"));
    setError(null);
    validate.mutate(
      {
        code: value,
        deliveryFee: basket.deliveryFee,
        subtotal: basket.subtotal,
        speed,
        account: flow === "store" ? "store" : "customer",
        when: scheduledFor ?? undefined,
      },
      {
        onSuccess: (res) => {
          dispatch(setPromoCode(res.code));
          setEditing(false);
        },
        onError: (e) => setError(e instanceof PromoError ? promoErrorText(t, e.reason, e.minOrder) : t("common.somethingWrong")),
      },
    );
  };

  // An applied code can stop qualifying when the basket changes (e.g. a shorter route under the minimum).
  const appliedProblem = promo && !promo.ok ? promoErrorText(t, promo.reason, promo.minOrder) : null;
  const canUsePoints = availablePoints >= POINTS_PER_AED;

  return (
    <Card tone="tint">
      <View className="mb-3 flex-row items-center gap-2">
        <Ionicons name="gift-outline" size={18} color={colors.brand} />
        <Text className="font-inter-semibold text-sm">{t("payment.offersTitle")}</Text>
      </View>
      <View className="gap-2">
        <Row
          icon="pricetag-outline"
          title={promoCode ? t("payment.promoApplied", { code: promoCode }) : t("payment.applyPromo")}
          subtitle={
            promoCode
              ? appliedProblem ?? `${t("payment.promoSaves", { amount: formatAED(promoDiscount) })} · ${t("payment.tapToRemove")}`
              : t("payment.haveCode")
          }
          active={!!promoCode && !appliedProblem}
          onPress={() => {
            if (promoCode) {
              dispatch(setPromoCode(null));
              setCode("");
            } else setEditing((e) => !e);
          }}
        />
        {editing && !promoCode && (
          <View>
            <View className="flex-row gap-2">
              <TextInput
                autoFocus
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder={t("payment.enterCode")}
                placeholderTextColor={colors.muted}
                value={code}
                onChangeText={(v) => {
                  setCode(v);
                  setError(null);
                }}
                onSubmitEditing={apply}
                returnKeyType="done"
                className="h-11 flex-1 rounded-xl border border-line bg-white px-3 font-inter text-sm text-ink"
                style={{ writingDirection: "ltr" }}
              />
              <Pressable
                accessibilityRole="button"
                disabled={validate.isPending}
                onPress={apply}
                className="h-11 min-w-[76px] items-center justify-center rounded-xl bg-brand px-4"
              >
                {validate.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text className="font-inter-semibold text-sm text-white">{t("payment.apply")}</Text>
                )}
              </Pressable>
            </View>
            {!!error && <Text className="mt-1.5 text-[11px] text-danger">{error}</Text>}
          </View>
        )}
        <Row
          icon="ribbon-outline"
          title={t("payment.redeemPoints")}
          subtitle={
            !canUsePoints
              ? t("payment.pointsNotEnough", { n: availablePoints, min: POINTS_PER_AED })
              : useLoyaltyPoints
                ? t("payment.pointsAppliedN", { n: points.points, amount: formatAED(points.amount) })
                : t("payment.pointsHintN", { n: availablePoints, rate: POINTS_PER_AED })
          }
          active={useLoyaltyPoints && points.amount > 0}
          disabled={!canUsePoints && !useLoyaltyPoints}
          onPress={() => dispatch(setUseLoyaltyPoints(!useLoyaltyPoints))}
        />
      </View>
      <View className="mt-3 flex-row items-center justify-between border-t border-brand-light pt-3">
        <Text className="font-inter-semibold text-sm">{t("payment.totalDiscount")}</Text>
        <Text className="font-inter-bold text-sm">{formatAED(discount)}</Text>
      </View>
    </Card>
  );
}
