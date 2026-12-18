import { useState } from "react";
import { Image, ImageSourcePropType, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Button, Header, OptionCard, Screen, Text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { images } from "@/constants/images";
import { useT } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store";
import { shallowEqual } from "react-redux";
import { setSpeed, setVehicle } from "@/store/slices/deliverySlice";
import { WhenPicker, type WhenMode } from "@/components/send/WhenPicker";

function Photo({ source }: { source: ImageSourcePropType }) {
  return <Image source={source} resizeMode="contain" style={{ width: 96, height: 56 }} />;
}

function Media({ icon }: { icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-light">
      <Ionicons name={icon} size={24} color={colors.brand} />
    </View>
  );
}

/** Frame 95 — Delivery Type + Choose Service. */
export default function DeliveryTypeScreen() {
  const t = useT();
  const dispatch = useAppDispatch();
  const { speed, vehicle, flow, scheduledFor } = useAppSelector(
    (s) => ({
      speed: s.delivery.speed,
      vehicle: s.delivery.vehicle,
      flow: s.delivery.flow,
      scheduledFor: s.delivery.scheduledFor,
    }),
    shallowEqual,
  );
  const [when, setWhen] = useState<WhenMode>(scheduledFor ? "schedule" : "now");
  const whenReady = when === "now" || !!scheduledFor;

  return (
    <Screen
      footer={
        <Button
          title={t("common.continue")}
          disabled={!speed || !vehicle || !whenReady}
          onPress={() => router.push(flow === "shopping" ? "/send/shopping" : "/send/pickup")}
        />
      }
    >
      <Header actions />
      <View className="mt-4 px-5">
        <Text className="font-inter-semibold text-base">{t("send.deliveryType")}</Text>
        <Text className="mt-0.5 text-xs text-body">{t("send.deliveryTypeSub")}</Text>
        <View className="mt-3 flex-row gap-3">
          <OptionCard
            selected={speed === "minutes"}
            onPress={() => dispatch(setSpeed("minutes"))}
            title={t("send.speedMinutes")}
            description={t("send.speedMinutesDesc")}
            media={<Media icon="flash-outline" />}
          />
          <OptionCard
            selected={speed === "standard"}
            onPress={() => dispatch(setSpeed("standard"))}
            title={t("send.speedStandard")}
            description={t("send.speedStandardDesc")}
            media={<Media icon="calendar-outline" />}
          />
        </View>

        <Text className="mt-8 font-inter-semibold text-base">{t("send.whenTitle")}</Text>
        <Text className="mb-3 mt-0.5 text-xs text-body">{t("send.whenSub")}</Text>
        <WhenPicker mode={when} onModeChange={setWhen} />

        <Text className="mt-8 font-inter-semibold text-base">{t("send.chooseService")}</Text>
        <Text className="mt-0.5 text-xs text-body">{t("send.chooseServiceSub")}</Text>
        <View className="mt-3 flex-row gap-3">
          <OptionCard
            selected={vehicle === "motorcycle"}
            onPress={() => dispatch(setVehicle("motorcycle"))}
            title={t("send.motorcycle")}
            description={t("send.motorcycleDesc")}
            media={<Photo source={images.scooter} />}
          />
          <OptionCard
            selected={vehicle === "car"}
            onPress={() => dispatch(setVehicle("car"))}
            title={t("send.car")}
            description={t("send.carDesc")}
            media={<Photo source={images.car} />}
          />
        </View>
      </View>
    </Screen>
  );
}
