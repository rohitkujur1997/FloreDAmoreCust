import { Ionicons } from "@expo/vector-icons";
import { ComponentProps } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { colors } from "@/src/theme/theme";

export default function SectionIntro({ eyebrow = "FLORE D’AMORE", title, description, icon = "flower-outline" }: {
  eyebrow?: string; title: string; description: string;
  icon?: ComponentProps<typeof Ionicons>["name"];
}) {
  return <View style={styles.card}>
    <View style={styles.top}><Text style={styles.eyebrow}>{eyebrow}</Text><Ionicons name={icon} size={28} color={colors.inkMuted} /></View>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    <Text style={styles.body}>{description}</Text>
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.cream, borderRadius: 24, padding: 24, marginBottom: 24 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  eyebrow: { flex: 1, color: colors.inkMuted, fontSize: 10, letterSpacing: 1.8, fontWeight: "800" },
  title: { color: colors.background, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 32, marginTop: 14 },
  body: { color: colors.inkMuted, fontSize: 14, lineHeight: 21, marginTop: 10 },
});
