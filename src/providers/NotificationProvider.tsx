import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { useRootNavigationState } from "expo-router";
import { useCustomer } from "@/src/features/customers/useCustomer";
import { useAuth } from "@/src/features/auth/useAuth";
import { auth } from "@/src/firebase/auth";
import { APP_CONFIG } from "@/src/constants/config";
import { markNotificationRead, registerPushToken } from "@/src/features/notifications/notification.service";
import { openNotificationTarget } from "@/src/features/notifications/notification.navigation";

if (Platform.OS !== "web") Notifications.setNotificationHandler({
  handleNotification: async notification => {
    const owned = !!auth.currentUser && notification.request.content.data?.customerId === auth.currentUser.uid;
    return { shouldShowBanner: owned, shouldShowList: owned, shouldPlaySound: owned, shouldSetBadge: false };
  },
});

export default function NotificationProvider() {
  const { user } = useAuth();
  const { customer } = useCustomer();
  const navigation = useRootNavigationState();
  const [pending, setPending] = useState<Notifications.NotificationResponse | null>(null);
  const uid = user?.uid;
  const enabled = customer?.status === "active" && customer.pushNotificationsEnabled;

  useEffect(() => {
    if (Platform.OS === "web") return;
    let active = true;
    void Notifications.getLastNotificationResponseAsync().then(response => { if (active && response) setPending(response); }).catch(() => {});
    const listener = Notifications.addNotificationResponseReceivedListener(setPending);
    return () => { active = false; listener.remove(); };
  }, []);

  useEffect(() => {
    if (!uid || !enabled || Platform.OS === "web") return;
    const register = () => { void registerPushToken(uid, false).catch(error => console.warn("Push registration failed", error)); };
    register();
    const appState = AppState.addEventListener("change", state => { if (state === "active") register(); });
    const tokens = Notifications.addPushTokenListener(register);
    return () => { appState.remove(); tokens.remove(); };
  }, [uid, enabled]);

  useEffect(() => {
    if (!pending || !navigation?.key || !uid || !customer) return;
    const data = pending.notification.request.content.data ?? {};
    // Keep a cold-start tap pending through sign-in/profile loading.
    if (data.customerId === uid && data.businessId === APP_CONFIG.businessId && customer.status === "active") {
      openNotificationTarget(data);
      if (typeof data.notificationId === "string" && !data.notificationId.includes("/")) {
        void markNotificationRead(data.notificationId).catch(() => {});
      }
    }
    void Notifications.clearLastNotificationResponseAsync().catch(() => {});
    // This acknowledges an external notification event after routing it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPending(null);
  }, [pending, navigation?.key, uid, customer]);
  return null;
}
