import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { colors, spacing } from "@/src/theme/theme";

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export default function AppInput({ label, error, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...props}
        onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
        style={[styles.input, focused && styles.focused, !!error && styles.invalid, props.editable === false && styles.disabled, props.style]}
      />
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 7,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    color: colors.text,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    paddingVertical: 12,
  },
  focused: { borderColor: colors.primary },
  invalid: { borderColor: colors.danger },
  disabled: { opacity: 0.6 },
  error: {
    color: colors.danger,
    fontSize: 12,
  },
});
