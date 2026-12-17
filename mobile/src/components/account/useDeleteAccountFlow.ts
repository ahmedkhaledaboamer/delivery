import { Alert } from "react-native";
import { router } from "expo-router";
import { useDeleteAccount } from "@/api/hooks";
import { forgetPresentedNotifications } from "@/components/notifications";
import { useAppDispatch } from "@/store";
import { logout } from "@/store/slices/authSlice";
import { resetDelivery } from "@/store/slices/deliverySlice";
import { resetDriver } from "@/store/slices/driverSlice";
import { useT } from "@/i18n";

/**
 * "Delete account": confirm, delete on the server, clear everything on the phone and go to sign-in.
 * Shared by the customer settings and the rider profile.
 */
export function useDeleteAccountFlow() {
  const t = useT();
  const dispatch = useAppDispatch();
  const deleteAccount = useDeleteAccount();

  const confirm = () =>
    Alert.alert(t("account.deleteAccountTitle"), t("account.deleteAccountBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("account.deleteAccountConfirm"),
        style: "destructive",
        onPress: () =>
          deleteAccount.mutate(undefined, {
            onSuccess: async () => {
              await forgetPresentedNotifications();
              dispatch(resetDelivery());
              dispatch(resetDriver());
              dispatch(logout());
              router.replace("/auth/sign-in");
              Alert.alert(t("account.accountDeletedTitle"), t("account.accountDeletedBody"));
            },
            onError: () => Alert.alert(t("account.deleteFailed"), t("account.tryAgain")),
          }),
      },
    ]);

  return { confirm, isPending: deleteAccount.isPending };
}
