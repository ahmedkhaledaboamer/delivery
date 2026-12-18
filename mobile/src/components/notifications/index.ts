import { useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, type Href } from "expo-router";
import type { Notification } from "@/api/types";
import { useNotifications } from "@/api/hooks";
import { translate, type TFunction } from "@/i18n";
import { Notifications, notificationsSupported, presentLocalNotification, urlOf } from "@/lib/notifications";
import { store, useAppSelector } from "@/store";

/** Where tapping a notification takes you (in-app list and phone notifications). */
export function notificationHref(n: Notification): Href {
  switch (n.kind) {
    case "rider":
    case "picked-up":
      return n.orderId ? `/orders/${n.orderId}/track` : "/(tabs)/orders";
    case "confirmed":
      return n.orderId ? `/orders/${n.orderId}` : "/(tabs)/orders";
    case "delivered":
      return n.orderId ? `/orders/${n.orderId}/delivered` : "/(tabs)/orders?tab=past";
    case "ticket":
      return n.ticketId ? `/account/ticket/${n.ticketId}` : "/account/tickets";
    case "welcome":
      return "/(tabs)/profile"; // "Save an address for faster booking"
  }
}

/**
 * Title and body in the app language. The server text (English) is the fallback when the
 * notification lacks the values the translation needs.
 */
export function notificationText(n: Notification, t: TFunction): { title: string; body: string } {
  const code = n.meta?.code ? `⁦${n.meta.code}⁩` : "";
  const name = n.meta?.name ?? "";
  const pick = (titleKey: string, bodyKey: string, needs: string[]) =>
    needs.every(Boolean) ? { title: t(titleKey, { name, code }), body: t(bodyKey, { name, code }) } : { title: n.title, body: n.body };
  switch (n.kind) {
    case "rider":
      return pick("notifications.riderTitle", "notifications.riderBody", [code, name]);
    case "picked-up":
      return pick("notifications.pickedUpTitle", "notifications.pickedUpBody", [code]);
    case "confirmed":
      return pick("notifications.confirmedTitle", "notifications.confirmedBody", [code]);
    case "delivered":
      return pick("notifications.deliveredTitle", "notifications.deliveredBody", [code, name]);
    case "ticket":
      return pick("notifications.ticketTitle", "notifications.ticketBody", [code, name]);
    case "welcome":
      return pick("notifications.welcomeTitle", "notifications.welcomeBody", []);
  }
}

/** Kinds worth a phone notification: things that happen while the user isn't looking. */
const PRESENTED_KINDS: Notification["kind"][] = ["rider", "picked-up", "delivered", "ticket"];
const SEEN_KEY = "apex-aora-presented-notifications";
const POLL_MS = 15_000;

/** Forget which notifications were already shown (after deleting the account). */
export const forgetPresentedNotifications = () => AsyncStorage.removeItem(SEEN_KEY);

/**
 * Shows new in-app notifications (rider assigned, picked up, delivered, support reply) as phone
 * notifications while the customer app is running. Stand-in for server push: remove it when the API
 * sends real push notifications (see lib/notifications.ts → registerForPushToken).
 */
export function useNotificationPresenter() {
  const user = useAppSelector((s) => s.auth.user);
  const enabled = notificationsSupported && !!user && user.role !== "driver";
  const { data } = useNotifications(enabled ? POLL_MS : false);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    if (!enabled || !data) return;
    queue.current = queue.current.then(async () => {
      try {
        const raw = await AsyncStorage.getItem(SEEN_KEY);
        if (!raw) {
          // First run on this phone: don't replay old notifications.
          await AsyncStorage.setItem(SEEN_KEY, JSON.stringify(data.map((n) => n.id)));
          return;
        }
        const seen = new Set<string>(JSON.parse(raw));
        const fresh = data.filter((n) => !seen.has(n.id));
        if (fresh.length === 0) return;
        const lang = store.getState().settings.language;
        const t: TFunction = (key, vars) => translate(lang, key, vars);
        for (const n of fresh) {
          seen.add(n.id);
          if (n.read || !PRESENTED_KINDS.includes(n.kind)) continue;
          const { title, body } = notificationText(n, t);
          await presentLocalNotification({ title, body, url: String(notificationHref(n)) });
        }
        await AsyncStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-300)));
      } catch {
        // storage unavailable — skip this round
      }
    });
  }, [data, enabled]);
}

/** Opens the screen a tapped phone notification points to (also when it launched the app). */
export function useNotificationTaps() {
  useEffect(() => {
    if (!notificationsSupported) return;
    const open = (url: string | null) => {
      if (!url) return;
      router.push(url as Href);
      Notifications.clearLastNotificationResponse();
    };
    open(urlOf(Notifications.getLastNotificationResponse()));
    const sub = Notifications.addNotificationResponseReceivedListener((response) => open(urlOf(response)));
    return () => sub.remove();
  }, []);
}
