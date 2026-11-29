import { serviceProblem } from "@/src/utils/service-error";
import { StyleSheet, Text, View } from "react-native";
import AppButton from "./AppButton";
import { colors, spacing } from "@/src/theme/theme";

export default function ErrorState({
  message,
  error,
  onRetry,
}: {
  message: string;
  error?: unknown;
  onRetry?: () => void;
}) {
  const problem = serviceProblem(error);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{problem?.title ?? "Unable to load"}</Text>
      <Text style={styles.message}>{problem?.message ?? message}</Text>
      {problem && <Text selectable style={styles.message}>Support reference: {problem.reference}</Text>}
      {onRetry && <AppButton title="Try Again" onPress={onRetry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  message: {
    color: colors.muted,
    lineHeight: 20,
  },
});
