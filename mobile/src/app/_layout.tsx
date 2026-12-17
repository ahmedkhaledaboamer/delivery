import "../global.css";
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import Ionicons from "@expo/vector-icons/Ionicons";
// Import each weight from its own file: the package index requires all 18 Inter / 8 Cairo files,
// which would ship ~9 MB of unused fonts in the app.
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Cairo_400Regular } from "@expo-google-fonts/cairo/400Regular";
import { Cairo_500Medium } from "@expo-google-fonts/cairo/500Medium";
import { Cairo_600SemiBold } from "@expo-google-fonts/cairo/600SemiBold";
import { Cairo_700Bold } from "@expo-google-fonts/cairo/700Bold";
import { persistor, store } from "@/store";
import { queryClient } from "@/api/queryClient";
import { applyLanguageDirection } from "@/i18n";
import { configureNotifications } from "@/lib/notifications";
import { useNotificationPresenter, useNotificationTaps } from "@/components/notifications";

SplashScreen.preventAutoHideAsync();
configureNotifications();

/** Phone notifications: shows new order / support updates and opens the right screen when one is tapped. */
function NotificationBridge() {
  useNotificationPresenter();
  useNotificationTaps();
  return null;
}

/** After saved state loads, make sure the layout direction matches the saved language (Arabic = RTL). */
function useDirectionSync(rehydrated: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!rehydrated) return;
    applyLanguageDirection(store.getState().settings.language).then((reloading) => {
      if (!reloading) setReady(true);
    });
  }, [rehydrated]);
  return ready;
}

function AppShell({ rehydrated }: { rehydrated: boolean }) {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    // Icons are on every screen (and drawn into map markers once), so their font loads with the others.
    ...Ionicons.font,
  });
  const directionReady = useDirectionSync(rehydrated);
  const ready = fontsLoaded && directionReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#FAFAFF" }, animation: "slide_from_right" }}>
        <Stack.Screen name="index" options={{ animation: "none" }} />
        <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
        <Stack.Screen name="driver" options={{ animation: "fade" }} />
      </Stack>
      <NotificationBridge />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <PersistGate persistor={persistor} loading={null}>
        {(rehydrated) => (
          <QueryClientProvider client={queryClient}>
            <AppShell rehydrated={rehydrated} />
          </QueryClientProvider>
        )}
      </PersistGate>
    </Provider>
  );
}
