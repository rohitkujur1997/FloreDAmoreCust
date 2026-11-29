import { hapticLight } from "@/src/utils/haptics";
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { colors, spacing } from "@/src/theme/theme";
type Props = { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: "primary" | "secondary" | "danger"; style?: ViewStyle };
export default function AppButton({ title, onPress, loading = false, disabled = false, variant = "primary", style }: Props) {
  const isDisabled = disabled || loading;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: isDisabled, busy: loading }} disabled={isDisabled} onPress={() => { void hapticLight(); onPress(); }} style={({ pressed }) => [styles.base, variant === "primary" && styles.primary, variant === "secondary" && styles.secondary, variant === "danger" && styles.danger, isDisabled && styles.disabled, pressed && !isDisabled && styles.pressed, style]}>
    {loading ? <ActivityIndicator color={variant === "secondary" ? colors.text : colors.background} /> : <Text style={[styles.text, variant === "secondary" && styles.secondaryText]}>{title}</Text>}
  </Pressable>;
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.85,
  },
  text: {
    color: colors.background,
    fontWeight: "800",
    fontSize: 15,
  },
  secondaryText: {
    color: colors.text,
  },
});
