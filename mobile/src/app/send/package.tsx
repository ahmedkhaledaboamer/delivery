import { Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Button, Screen, Text, TextField } from "@/components/ui";
import { TermsAgreement } from "@/components/delivery";
import { FlowHeader, FlowSheet, PREFERENCES } from "@/components/send";
import { brandGradient, colors } from "@/constants/theme";
import { useT } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store";
import { shallowEqual } from "react-redux";
import {
  setDeliveryNotes,
  setPackageContents,
  togglePreference,
} from "@/store/slices/deliverySlice";


/** Package and notes (4 of 7). Contents are hidden for personal shopping (7.png). */
export default function PackageScreen() {
  const t = useT();
  const dispatch = useAppDispatch();
  const { flow, packageContents, preferences, deliveryNotes, agreedToTerms } = useAppSelector(
    (s) => ({
      flow: s.delivery.flow,
      packageContents: s.delivery.packageContents,
      preferences: s.delivery.preferences,
      deliveryNotes: s.delivery.deliveryNotes,
      agreedToTerms: s.delivery.agreedToTerms,
    }),
    shallowEqual,
  );
  const isShopping = flow === "shopping";
  const canContinue = agreedToTerms && (isShopping || !!packageContents.trim());

  return (
    <Screen
      edges={["bottom"]}
      background="white"
      footer={<Button title={t("common.continue")} disabled={!canContinue} onPress={() => router.push("/send/review")} />}
    >
      <FlowHeader step={t("send.stepPackage")} title={t("send.packageTitle")} subtitle={t("send.packageSub")} />
      <FlowSheet>
        <View>
          {!isShopping && (
            <TextField
              label={t("send.whatsInside")}
              hint="required"
              value={packageContents}
              onChangeText={(v) => dispatch(setPackageContents(v))}
              placeholder={t("send.whatsInsidePlaceholder")}
            />
          )}

          <Text className="mb-2 font-inter-medium text-sm">
            {t("send.deliveryPreference")} <Text className="text-xs text-muted">{t("send.optionalDot")}</Text>
          </Text>
          <View className="mb-5 flex-row gap-2">
            {PREFERENCES.map((p) => {
              const active = preferences.includes(p.value);
              return (
                <Pressable
                  key={p.value}
                  accessibilityRole="checkbox"
                  accessibilityLabel={t(p.labelKey)}
                  accessibilityState={{ checked: active }}
                  onPress={() => dispatch(togglePreference(p.value))}
                  className={`aspect-square flex-1 items-center justify-center overflow-hidden rounded-xl border px-1 ${
                    active ? "border-brand bg-brand" : "border-brand-light bg-white"
                  }`}
                >
                  {active && (
                    <LinearGradient
                      colors={[...brandGradient]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
                    />
                  )}
                  <Ionicons name={p.icon} size={18} color={active ? colors.white : colors.brand} />
                  <Text
                    className={`mt-1 text-center text-[10px] leading-3 ${active ? "font-inter-semibold text-white" : "text-ink"}`}
                  >
                    {t(p.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextField
            label={t("send.deliveryNotes")}
            hint="optional"
            showCounter
            maxLength={200}
            multiline
            value={deliveryNotes}
            onChangeText={(v) => dispatch(setDeliveryNotes(v))}
            placeholder={t("send.deliveryNotesPlaceholder")}
          />

          <Text className="mb-5 text-xs text-muted">{t("send.sealPackage")}</Text>
          <View className="mb-4 rounded-xl border border-brand-light bg-brand-lighter p-4">
            <TermsAgreement />
          </View>
        </View>
      </FlowSheet>
    </Screen>
  );
}
