import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useState } from "react";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { goBack } from "@/src/utils/navigation";
import { logout } from "@/src/features/auth/auth.service";
import { getErrorMessage } from "@/src/utils/error.utils";
import { colors } from "@/src/theme/theme";

export default function PageHeader({ title, fallback = "/", exitProfile = false }: { title: string; fallback?: Href; exitProfile?: boolean }) {
  const [busy, setBusy] = useState(false);
  async function back() {
    if (!exitProfile) { goBack(fallback); return; }
    if (busy) return;
    setBusy(true);
    try { await logout(); router.replace("/(auth)/login"); }
    catch (error) { Alert.alert("Unable to sign out", getErrorMessage(error)); }
    finally { setBusy(false); }
  }
  return <SafeAreaView edges={["top", "left", "right"]} style={styles.safe}>
    <View style={styles.row}>
      <Pressable onPress={() => void back()} disabled={busy} accessibilityRole="button" accessibilityLabel={exitProfile ? "Sign out and return to login" : "Go back"} style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}>
        <Ionicons name={exitProfile ? "log-out-outline" : "chevron-back"} size={22} color={colors.primary} />
        <Text style={styles.label}>{exitProfile ? "Sign out" : "Back"}</Text>
      </Pressable>
      <Text accessibilityRole="header" style={styles.title} numberOfLines={2}>{title}</Text>
      <View style={styles.balance} accessible={false} />
    </View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { backgroundColor: colors.background },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: 12, gap: 8 },
  back: { minHeight: 44, width: 76, flexDirection: "row", alignItems: "center", gap: 2 },
  balance: { width: 76 },
  label: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  title: { flex: 1, textAlign: "center", paddingVertical: 10, color: colors.text, fontSize: 15, fontWeight: "600" },
});
