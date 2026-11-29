import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/src/theme/theme";

export default function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}><Ionicons name="flower-outline" size={30} color={colors.inkMuted} /></View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 48,
    alignItems: "center",
    gap: spacing.sm,
  },
  title: {
    textAlign: "center",
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  message: {
    color: colors.muted,
    textAlign: "center",
    maxWidth: 300,
    lineHeight: 20,
  },
});
