import { AppState, Platform } from "react-native";
import { focusManager, QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

// React Native has no window focus: tell TanStack Query when the app is in the foreground, so
// polling (tracking, notifications, rider requests) stops in the background and stale data
// refreshes when the app comes back.
AppState.addEventListener("change", (status) => {
  if (Platform.OS !== "web") focusManager.setFocused(status === "active");
});

// Offline handling (onlineManager + expo-network) belongs here once screens talk to the real API.
// It is left out for now: every query is answered by the on-device fake API, and pausing
// queries while offline would only stop the demo from working without a connection.
