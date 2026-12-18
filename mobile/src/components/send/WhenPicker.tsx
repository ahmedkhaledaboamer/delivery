import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SegmentedTabs, Text } from "@/components/ui";
import { formatDayMonth, formatTime, formatWeekday } from "@/lib/format";
import { useT, type TFunction } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store";
import { setScheduledFor } from "@/store/slices/deliverySlice";

export type WhenMode = "now" | "schedule";

/** Bookable days (today + 6), 30-minute slots from 08:00 to 21:30, earliest slot at least 60 min away. */
export const SCHEDULE_DAYS = 7;
const FIRST_SLOT_MIN = 8 * 60;
const LAST_SLOT_MIN = 21 * 60 + 30;
const SLOT_STEP_MIN = 30;
export const MIN_LEAD_MS = 60 * 60_000;

type Day = { key: string; iso: string; slots: string[] };

function buildDays(now = Date.now()): Day[] {
  const days: Day[] = [];
  for (let i = 0; i < SCHEDULE_DAYS; i++) {
    const base = new Date(now);
    base.setDate(base.getDate() + i);
    base.setHours(0, 0, 0, 0);
    const slots: string[] = [];
    for (let m = FIRST_SLOT_MIN; m <= LAST_SLOT_MIN; m += SLOT_STEP_MIN) {
      const slot = new Date(base.getTime() + m * 60_000);
      if (slot.getTime() >= now + MIN_LEAD_MS) slots.push(slot.toISOString());
    }
    days.push({ key: base.toDateString(), iso: base.toISOString(), slots });
  }
  return days;
}

/** True when a scheduled slot is still far enough away to be booked. */
export const isSlotStillValid = (iso: string) => new Date(iso).getTime() >= Date.now() + 30 * 60_000;

/** "Today", "Tomorrow" or "Sat". */
export function dayName(t: TFunction, iso: string) {
  const d = new Date(iso).toDateString();
  if (d === new Date().toDateString()) return t("send.today");
  if (d === new Date(Date.now() + 86_400_000).toDateString()) return t("send.tomorrow");
  return formatWeekday(iso);
}

/** "Tomorrow, 4 Nov · 14:30" */
export const scheduleLabel = (t: TFunction, iso: string) => `${dayName(t, iso)}, ${formatDayMonth(iso)} · ${formatTime(iso)}`;

/**
 * "Deliver now / Schedule" with day chips and time slots.
 * The parent owns `mode` so it can block Continue while "Schedule" has no slot yet.
 */
export function WhenPicker({ mode, onModeChange }: { mode: WhenMode; onModeChange: (m: WhenMode) => void }) {
  const t = useT();
  const dispatch = useAppDispatch();
  const scheduledFor = useAppSelector((s) => s.delivery.scheduledFor);
  const days = useMemo(() => buildDays(), []);
  const [dayKey, setDayKey] = useState(() =>
    scheduledFor ? new Date(scheduledFor).toDateString() : (days.find((d) => d.slots.length > 0)?.key ?? days[0].key),
  );
  const day = days.find((d) => d.key === dayKey) ?? days[0];

  return (
    <View>
      <SegmentedTabs<WhenMode>
        value={mode}
        onChange={(m) => {
          onModeChange(m);
          if (m === "now") dispatch(setScheduledFor(null));
        }}
        options={[
          { value: "now", label: t("send.deliverNow"), icon: "flash-outline" },
          { value: "schedule", label: t("send.schedule"), icon: "calendar-outline" },
        ]}
      />

      {mode === "schedule" && (
        <View className="mt-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map((d) => {
              const selected = d.key === day.key;
              const empty = d.slots.length === 0;
              return (
                <Pressable
                  key={d.key}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled: empty }}
                  disabled={empty}
                  onPress={() => setDayKey(d.key)}
                  className={`w-[72px] items-center rounded-2xl border py-2.5 ${selected ? "border-brand bg-brand-lighter" : "border-line bg-white"} ${
                    empty ? "opacity-40" : "active:opacity-80"
                  }`}
                >
                  <Text className={`font-inter-semibold text-xs ${selected ? "text-brand-dark" : "text-ink"}`}>{dayName(t, d.iso)}</Text>
                  <Text className="mt-0.5 text-[11px] text-muted">{formatDayMonth(d.iso)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {day.slots.length === 0 ? (
            <Text className="mt-4 text-xs text-muted">{t("send.noSlotsToday")}</Text>
          ) : (
            <View className="mt-4 flex-row flex-wrap gap-2">
              {day.slots.map((iso) => {
                const selected = iso === scheduledFor;
                return (
                  <Pressable
                    key={iso}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => dispatch(setScheduledFor(iso))}
                    className={`h-10 w-[72px] items-center justify-center rounded-xl border ${
                      selected ? "border-brand bg-brand" : "border-line bg-white active:bg-brand-lighter"
                    }`}
                  >
                    <Text className={`font-inter-semibold text-xs ${selected ? "text-white" : "text-ink"}`}>{formatTime(iso)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          <Text className="mt-3 text-[11px] text-muted">{t("send.scheduleHint")}</Text>
        </View>
      )}
    </View>
  );
}
