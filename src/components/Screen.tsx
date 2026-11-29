import { useSegments } from "expo-router";
import { PropsWithChildren } from "react";
import { RefreshControl, ScrollView, StyleSheet, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme/theme";

type Props = PropsWithChildren<{
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentContainerStyle?: ViewStyle;
}>;

export default function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  contentContainerStyle,
}: Props) {
  const segments = useSegments();
  const hasHeader = ["coupon", "offer", "order", "notifications", "edit-profile", "notification-settings", "privacy", "network-error", "dish"].includes(segments[0] ?? "") || segments.some(segment => segment === "complete-profile");
  const isTab = segments[0] === "(tabs)";
  const edges = isTab ? ["top", "left", "right"] as const : hasHeader ? ["left", "right", "bottom"] as const : ["top", "left", "right", "bottom"] as const;
  if (!scroll) {
    return (
      <SafeAreaView edges={edges} style={[styles.safe, contentContainerStyle]}>
        {children}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={edges} style={styles.safe}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={onRefresh ? true : undefined}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} progressBackgroundColor={colors.surface} title="Refreshing…" titleColor={colors.muted} /> : undefined}
        contentContainerStyle={[styles.content, contentContainerStyle]}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: spacing.lg,
    paddingBottom: 40,
  },
});
