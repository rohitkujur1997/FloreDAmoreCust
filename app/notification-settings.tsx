import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { getErrorMessage } from "@/src/utils/error.utils";
import SectionIntro from "@/src/components/SectionIntro";
import ErrorState from "@/src/components/ErrorState";
import { useState } from "react";

import { goBack } from "@/src/utils/navigation";
import Screen from "@/src/components/Screen";
import LoadingScreen from "@/src/components/LoadingScreen";
import AppButton from "@/src/components/AppButton";
import { useCustomer } from "@/src/features/customers/useCustomer";
import { updateCustomerProfile } from "@/src/features/customers/customer.service";
import { registerPushToken, unregisterPushToken } from "@/src/features/notifications/notification.service";
import { useAuth } from "@/src/features/auth/useAuth";
import { colors, spacing } from "@/src/theme/theme";

export default function NotificationSettingsScreen() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const { customer, loading, error } = useCustomer();

  if (loading) return <LoadingScreen />;
  if (error || !customer) return <ErrorState error={error} message="Unable to load your profile." />;

  return (
    <Screen>
      <SectionIntro title="Stay in the loop." description="A little café news, just the way you like it." icon="notifications-outline" />

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Push notifications</Text>
          <Text style={styles.body}>
            Get notified when your coupon is redeemed or a new coupon is added.
          </Text>
        </View>
        <Switch
          disabled={saving}
          value={customer.pushNotificationsEnabled}
          onValueChange={async (enabled) => {
            if (!user) return;

            setSaving(true);
            try {
              if (enabled && !(await registerPushToken(user.uid))) {
                Alert.alert("Notifications unavailable", "Allow notifications in your device settings, then try again on a physical device.");
                return;
              }
              await updateCustomerProfile(user.uid, { pushNotificationsEnabled: enabled });
              if (!enabled) await unregisterPushToken(user.uid);
            } catch (error) {
              Alert.alert("Unable to save settings", getErrorMessage(error));
            } finally { setSaving(false); }

          }}
        />
      </View>

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Offers & promotions</Text>
          <Text style={styles.body}>
            Also send push alerts for new cafe offers when push notifications are enabled.
          </Text>
        </View>
        <Switch
          disabled={saving}
          value={customer.marketingConsent}
          onValueChange={async (enabled) => {
            if (!user) return;
            setSaving(true);
            try {
              await updateCustomerProfile(user.uid, { marketingConsent: enabled });
            } catch {
              Alert.alert("Unable to save settings", "Please try again.");
            } finally { setSaving(false); }
          }}
        />
      </View>

      <AppButton title="Done" variant="secondary" onPress={() => goBack("/(tabs)/profile")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    marginBottom: spacing.xl,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  label: { color: colors.text, fontWeight: "900", fontSize: 16 },
  body: { color: colors.muted, marginTop: 5, lineHeight: 18 },
});
