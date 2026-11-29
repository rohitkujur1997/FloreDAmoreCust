import { hapticError } from "@/src/utils/haptics";
import { Alert, Platform, StyleSheet, Text, View } from "react-native";
import { useRef, useState } from "react";

import { router } from "expo-router";
import AppButton from "@/src/components/AppButton";
import Screen from "@/src/components/Screen";
import SupportLinks from "@/src/components/SupportLinks";
import { loginApple, loginGoogle } from "@/src/features/auth/auth.service";
import { colors, spacing } from "@/src/theme/theme";
import { getErrorMessage } from "@/src/utils/error.utils";

export default function LoginScreen() {
  const [loading, setLoading] = useState<"google" | "apple" | null>(null);
  const busy = useRef(false);
  async function login(provider: "google" | "apple") {
    if (busy.current) return;
    busy.current = true;
    setLoading(provider);
    try {
      const result = await (provider === "google" ? loginGoogle() : loginApple());
      router.replace(result.requiresProfile ? "/(auth)/complete-profile" : "/(tabs)");
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? error.code : null;
      if (!["auth/cancelled", "auth/popup-closed-by-user", "auth/cancelled-popup-request", "ERR_REQUEST_CANCELED", "SIGN_IN_CANCELLED"].includes(String(code))) {
        void hapticError();
        Alert.alert("Unable to sign in", getErrorMessage(error));
      }
    } finally { busy.current = false; setLoading(null); }
  }
  return (
    <Screen contentContainerStyle={styles.screen}>
      <View style={styles.hero}>
        <Text style={styles.brand}>FLORE D’AMORE</Text>
        <Text style={styles.title}>Your offers,{"\n"}your rewards.</Text>
        <Text style={styles.subtitle}>Sign in to discover cafe offers, collect your coupons and revisit your favourite orders.</Text>
      </View>
      <View style={styles.actions}>
        <AppButton title="Continue with Google" onPress={() => void login("google")} loading={loading === "google"} disabled={loading !== null} />
        {Platform.OS === "ios" && <AppButton title="Continue with Apple" variant="secondary" onPress={() => void login("apple")} loading={loading === "apple"} disabled={loading !== null} />}
      </View>
      <View style={styles.actions}>
        <Text style={styles.footer}>Read our privacy information or contact the cafe below.</Text>
        <SupportLinks />
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: "center", gap: 44 },
  hero: { gap: spacing.md },
  brand: { color: colors.primary, fontSize: 12, fontWeight: "700", letterSpacing: 2.4 },
  title: { color: colors.text, fontSize: 38, lineHeight: 45, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 24 },
  actions: { gap: spacing.md },
  footer: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
});
