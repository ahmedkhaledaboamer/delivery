import { Redirect } from "expo-router";
import { useAppSelector } from "@/store";
import { shallowEqual } from "react-redux";

/**
 * Entry: first launch -> splash/onboarding; signed-in driver -> driver app;
 * signed-in customer/store or guest -> home; otherwise -> sign in.
 */
export default function Index() {
  const { hasOnboarded, user, isGuest } = useAppSelector(
    (s) => ({ hasOnboarded: s.auth.hasOnboarded, user: s.auth.user, isGuest: s.auth.isGuest }),
    shallowEqual,
  );
  if (!hasOnboarded) return <Redirect href="/onboarding/splash" />;
  if (user?.role === "driver") return <Redirect href="/driver" />;
  if (user || isGuest) return <Redirect href="/(tabs)" />;
  return <Redirect href="/auth/sign-in" />;
}
