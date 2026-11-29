import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";

import { router } from "expo-router";
import { colors, spacing } from "@/src/theme/theme";

export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL || "kujur.rohitgadget95@gmail.com";
export const PRIVACY_POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || "";

export async function openSupportLink(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Unable to open link", `Please contact ${SUPPORT_EMAIL} using your email app.`);
  }
}

export default function SupportLinks() {
  return (
    <View style={styles.links}>
      <Pressable accessibilityRole="link" style={styles.link} onPress={() => router.push("/privacy")}>
        <Text style={styles.text}>Privacy</Text>
      </Pressable>
      <Pressable accessibilityRole="link" style={styles.link} onPress={() => void openSupportLink(`mailto:${SUPPORT_EMAIL}`)}>
        <Text style={styles.text}>Contact support</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.lg },
  link: { minHeight: 48, justifyContent: "center" },
  text: { color: colors.primary, fontWeight: "700" },
});
