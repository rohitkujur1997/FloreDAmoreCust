import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import AccountDeletionCard from "@/src/features/account/AccountDeletionCard";
import DeveloperTesting from "@/src/components/DeveloperTesting";
import { readCache } from "@/src/cache/read-cache";
import SectionIntro from "@/src/components/SectionIntro";
import { Ionicons } from "@expo/vector-icons";
import { ComponentProps, useState } from "react";

import { router } from "expo-router";
import Screen from "@/src/components/Screen";
import SupportLinks from "@/src/components/SupportLinks";
import LoadingScreen from "@/src/components/LoadingScreen";
import AppButton from "@/src/components/AppButton";
import { useCustomer } from "@/src/features/customers/useCustomer";
import { logout } from "@/src/features/auth/auth.service";
import { colors, spacing } from "@/src/theme/theme";

export default function ProfileScreen() {
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheMessage, setCacheMessage] = useState("");
  const { customer, loading } = useCustomer();

  if (loading) return <LoadingScreen />;

  return (
    <Screen>
      <SectionIntro title="Your little corner." description="Your details, your café moments, and the things you love." icon="heart-outline" />

      <View style={styles.profileCard}>
        <View style={styles.avatar}><Text style={styles.initials}>{`${customer?.firstName?.charAt(0) ?? ""}${customer?.lastName?.charAt(0) ?? ""}`.toUpperCase() || "F"}</Text></View>
        <Text style={styles.member}>PART OF THE FLORE FAMILY</Text>
        <Text style={styles.name}>
          {[customer?.firstName, customer?.lastName].filter(Boolean).join(" ")}
        </Text>
        <Text style={styles.email}>{customer?.email}</Text>
        {!!customer?.dateOfBirth && (
          <Text style={styles.meta}>Birthday: {customer.dateOfBirth}</Text>
        )}
      </View>

      <MenuItem label="Order history" icon="receipt-outline" onPress={() => router.push("/(tabs)/orders")} />
      <MenuItem label="Explore the menu" icon="restaurant-outline" onPress={() => router.push("/(tabs)/menu")} />
      <MenuItem label="Edit Profile" icon="person-outline" onPress={() => router.push("/edit-profile")} />
      <MenuItem
        label="Notification Settings" icon="notifications-outline"
        onPress={() => router.push("/notification-settings")}
      />
      <MenuItem label="Privacy" icon="shield-checkmark-outline" onPress={() => router.push("/privacy")} />

      <AppButton title="Clear cache" variant="secondary" loading={clearingCache} onPress={async () => {
        setClearingCache(true); setCacheMessage("");
        try { await readCache.clear(); setCacheMessage("Saved menus and order history cleared. You’re still signed in."); }
        catch { setCacheMessage("Couldn’t clear the cache. Please try again."); }
        finally { setClearingCache(false); }
      }} />
      <Text style={styles.meta}>{cacheMessage || "Remove saved menu and history data from this device. Fresh data loads when you next open those pages."}</Text>

      <AppButton
        title="Sign Out"
        variant="secondary"
        style={{ marginTop: spacing.xl }}
        onPress={() => {
          Alert.alert("Sign out?", "You can sign in again anytime.", [
            { text: "Cancel", style: "cancel" },
            {
              text: "Sign Out",
              style: "destructive",
              onPress: async () => {
                try {
                  await logout();
                  router.replace("/(auth)/login");
                } catch {
                  Alert.alert("Unable to sign out", "Please reconnect and try again so this device can be removed from notifications.");
                }
              },
            },
          ]);
        }}
      />
      <AccountDeletionCard />
      <DeveloperTesting />
      <SupportLinks />
    </Screen>
  );
}

function MenuItem({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [styles.menu, pressed && { opacity: 0.75 }]} onPress={onPress}>
      <View style={styles.menuIcon}><Ionicons name={icon} size={21} color={colors.primary} /></View>
      <Text style={styles.menuText}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 66, height: 66, borderRadius: 33, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  initials: { color: colors.background, fontSize: 23, fontWeight: "700" },
  member: { color: colors.primary, fontSize: 9, letterSpacing: 1.6, marginBottom: 10 },
  menuIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center", marginRight: 12 },
  title: { color: colors.text, fontSize: 30, fontWeight: "900" },
  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: spacing.xl,
    marginTop: 0,
    marginBottom: spacing.xl,
  },
  name: { color: colors.text, fontSize: 22, fontWeight: "900" },
  email: { color: colors.muted, marginTop: 6 },
  meta: { color: colors.primary, marginTop: 10 },
  menu: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    marginBottom: 10,
    paddingVertical: 12,
    paddingHorizontal: spacing.lg,
  },
  menuText: { flex: 1, color: colors.text, fontWeight: "800" },
  chevron: { color: colors.primary, fontSize: 28 },
});
