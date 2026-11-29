import PageHeader from "@/src/components/PageHeader";
import NotificationProvider from "@/src/providers/NotificationProvider";
import "react-native-reanimated";

import AppProviders from "@/src/providers/AppProviders";
import { colors } from "@/src/theme/theme";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProviders>
        <NotificationProvider />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="dish/[dishId]" options={{ headerShown: true, header: () => <PageHeader title="From our kitchen" fallback="/(tabs)/menu" /> }} />
          <Stack.Screen name="coupon/[couponId]" options={{ headerShown: true, header: () => <PageHeader title="Your coupon" fallback="/(tabs)/coupons" /> }} />
          <Stack.Screen name="offer/[offerId]" options={{ headerShown: true, header: () => <PageHeader title="Offer details" fallback="/(tabs)/offers" /> }} />
          <Stack.Screen name="order/[orderId]" options={{ headerShown: true, header: () => <PageHeader title="Your receipt" fallback="/(tabs)/orders" /> }} />
          <Stack.Screen name="notifications/index" options={{ headerShown: true, header: () => <PageHeader title="Notifications" fallback="/(tabs)" /> }} />
          <Stack.Screen name="edit-profile" options={{ headerShown: true, header: () => <PageHeader title="Edit profile" fallback="/(tabs)/profile" /> }} />
          <Stack.Screen name="notification-settings" options={{ headerShown: true, header: () => <PageHeader title="Notification settings" fallback="/(tabs)/profile" /> }} />
          <Stack.Screen name="privacy" options={{ headerShown: true, header: () => <PageHeader title="Privacy" fallback="/" /> }} />
          <Stack.Screen name="network-error" options={{ headerShown: true, header: () => <PageHeader title="Connection" fallback="/" /> }} />
        </Stack>
      </AppProviders>
    </GestureHandlerRootView>
  );
}
