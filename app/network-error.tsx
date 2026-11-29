import AppButton from "@/src/components/AppButton";
import Screen from "@/src/components/Screen";
import { colors, spacing } from "@/src/theme/theme";
import NetInfo from "@react-native-community/netinfo";
import { router } from "expo-router";
import { StyleSheet, Text } from "react-native";

export default function NetworkErrorScreen() {
  return (
    <Screen contentContainerStyle={styles.screen}>
      <Text style={styles.icon}>☁️</Text>
      <Text style={styles.title}>No internet connection</Text>
      <Text style={styles.body}>
        Check your Wi-Fi or mobile data connection and try again.
      </Text>
      <AppButton
        title="Try Again"
        onPress={async () => {
          const state = await NetInfo.fetch();
          if (state.isConnected && state.isInternetReachable !== false) {
            router.replace("/");
          }
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
  },
  icon: { fontSize: 56 },
  title: { color: colors.text, fontSize: 27, fontWeight: "900" },
  body: {
    color: colors.muted,
    textAlign: "center",
    maxWidth: 320,
    lineHeight: 21,
  },
});
