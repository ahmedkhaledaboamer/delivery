import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { store } from "@/store";

/**
 * Phone notifications (expo-notifications, SDK 58).
 *
 * Today everything is LOCAL: the app shows a notification when the (fake) server records something new
 * for the user — a rider assigned, parcel picked up, delivered, a support reply. See useNotificationPresenter.
 * Once the API exists, the server sends real push notifications instead: call registerForPushToken()
 * after sign-in and send the token to the API.
 *
 * expo-notifications works on Android and iOS only; on web every function here does nothing.
 */

const supported = Platform.OS === "android" || Platform.OS === "ios";
const CHANNEL_ID = "deliveries";

/** Show notifications as banners even while the app is open. Call once at startup. */
export function configureNotifications() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Android needs a channel before it can show (or even ask permission for) notifications. */
async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Deliveries & support",
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#7C3AED",
  });
}

/** Asks for permission if we don't have it yet. Returns true when notifications can be shown. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** True when the user allowed notifications in the system settings (never prompts). */
async function hasPermission() {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/**
 * Shows a notification right away, if the user has them switched on (Settings) and allowed them.
 * `url` is the in-app route opened when it's tapped (see useNotificationTaps).
 */
export async function presentLocalNotification(n: { title: string; body: string; url?: string }) {
  if (!supported || !store.getState().settings.pushNotifications) return;
  if (!(await hasPermission())) return;
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: n.title, body: n.body, data: n.url ? { url: n.url } : {} },
    trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
  });
}

/**
 * Placeholder for real push notifications. When the backend exists:
 *   1. ensureNotificationPermission()
 *   2. const { data } = await Notifications.getExpoPushTokenAsync({ projectId }) — projectId from app.json → extra.eas.projectId
 *   3. POST the token to the API (e.g. /me/push-tokens) so the server can push order and ticket updates.
 * Not called anywhere yet, and it contacts no remote service.
 */
export async function registerForPushToken(): Promise<string | null> {
  return null;
}

/** Route stored in a tapped notification, if any. */
export function urlOf(response: Notifications.NotificationResponse | null | undefined): string | null {
  const url = response?.notification.request.content.data?.url;
  return typeof url === "string" ? url : null;
}

export { Notifications, supported as notificationsSupported };
