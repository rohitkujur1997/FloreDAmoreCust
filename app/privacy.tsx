import { goBack } from "@/src/utils/navigation";
import { StyleSheet, Text } from "react-native";
import Screen from "@/src/components/Screen";
import AppButton from "@/src/components/AppButton";
import { SUPPORT_EMAIL, PRIVACY_POLICY_URL, openSupportLink } from "@/src/components/SupportLinks";
import { colors, spacing } from "@/src/theme/theme";

export default function PrivacyScreen() {
  return (
    <Screen contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Privacy</Text>
      <Text style={styles.body}>
        Your account data is used to provide coupons, order history,
        customer rewards and the preferences you choose. Date of birth is
        optional and is used for birthday rewards when provided.
      </Text>
      <Text style={styles.body}>
        Promotional messaging should only be sent when marketing consent is
        enabled. Push notifications can be disabled from Notification Settings
        or your device settings.
      </Text>
      <Text style={styles.body}>For privacy questions, contact {SUPPORT_EMAIL}.</Text>
      {PRIVACY_POLICY_URL?.startsWith("https://") && (
        <AppButton title="Read full privacy policy" variant="secondary" onPress={() => void openSupportLink(PRIVACY_POLICY_URL)} />
      )}
      <AppButton title="Contact support" variant="secondary" onPress={() => void openSupportLink(`mailto:${SUPPORT_EMAIL}`)} />
      <AppButton title="Back" variant="secondary" onPress={() => goBack()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg },
  title: { color: colors.text, fontSize: 30, fontWeight: "900" },
  body: { color: colors.muted, lineHeight: 22 },
});
