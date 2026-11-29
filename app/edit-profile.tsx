import { hapticError, hapticSuccess, hapticWarning } from "@/src/utils/haptics";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { getErrorMessage } from "@/src/utils/error.utils";
import SectionIntro from "@/src/components/SectionIntro";
import { goBack } from "@/src/utils/navigation";
import ErrorState from "@/src/components/ErrorState";
import type { Customer } from "@/src/features/customers/customer.types";
import { useState } from "react";

import DateOfBirthField from "@/src/components/DateOfBirthField";
import { isValidBirthDate } from "@/src/utils/birth-date";

import Screen from "@/src/components/Screen";
import LoadingScreen from "@/src/components/LoadingScreen";
import AppInput from "@/src/components/AppInput";
import AppButton from "@/src/components/AppButton";
import { useCustomer } from "@/src/features/customers/useCustomer";
import { updateCustomerProfile } from "@/src/features/customers/customer.service";
import { useAuth } from "@/src/features/auth/useAuth";
import { colors, spacing } from "@/src/theme/theme";

export default function EditProfileScreen() {
  const { customer, loading, error, retry } = useCustomer();
  if (loading) return <LoadingScreen />;
  if (error || !customer) return <Screen><ErrorState error={error} message="Unable to load your profile." onRetry={retry} /></Screen>;
  return <ProfileForm key={customer.id} customer={customer} />;
}

function ProfileForm({ customer }: { customer: Customer }) {
  const { user } = useAuth();

  const [firstName, setFirstName] = useState(customer.firstName ?? "");
  const [lastName, setLastName] = useState(customer.lastName ?? "");
  const [phone, setPhone] = useState(customer.phone ?? "");
  const [dob, setDob] = useState(customer.dateOfBirth ?? "");
  const [marketingConsent, setMarketingConsent] = useState(customer.marketingConsent);
  const [saving, setSaving] = useState(false);

  return (
    <Screen>
      <SectionIntro title="Make yourself at home." description="Keep your details up to date for a more personal café experience." icon="person-outline" />

      <View style={styles.form}>
        <AppInput label="First name" autoComplete="given-name" autoCapitalize="words" editable={!saving} value={firstName} onChangeText={setFirstName} maxLength={50} />
        <AppInput label="Last name (optional)" autoComplete="family-name" autoCapitalize="words" editable={!saving} value={lastName} onChangeText={setLastName} maxLength={50} />
        <AppInput
          label="Phone"
          autoComplete="tel"
          editable={!saving}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={20}
        />

        <DateOfBirthField value={dob} onChange={setDob} disabled={saving} />

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Offers & promotions</Text>
            <Text style={styles.helper}>
              Allow relevant promotional messages and rewards.
            </Text>
          </View>
          <Switch
            disabled={saving}
            value={marketingConsent}
            onValueChange={setMarketingConsent}
          />
        </View>

        <AppButton
          title="Save Changes"
          loading={saving}
          onPress={async () => {
            if (!user || saving) return;
            if (dob && !isValidBirthDate(dob)) {
              Alert.alert("Check your birthday", "Choose a valid date that is not in the future.");
              return;
            }
            if (firstName.trim().length < 2 || firstName.trim().length > 50) {
              void hapticWarning();
              Alert.alert("Check your name", "First name must be between 2 and 50 characters.");
              return;
            }
            setSaving(true);
            try {
              await updateCustomerProfile(user.uid, {
                firstName: firstName.trim(),
                lastName: lastName.trim() || null,
                phone: phone.trim() || null,
                dateOfBirth: dob || null,
                marketingConsent,
              });
              void hapticSuccess();
              Alert.alert("Saved", "Profile updated.");
              goBack();
            } catch (error) {
              void hapticError();
              Alert.alert("Unable to save", getErrorMessage(error));
            } finally {
              setSaving(false);
            }
          }}
        />
        <AppButton title="Cancel" variant="secondary" disabled={saving} onPress={() => goBack()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 30, fontWeight: "900" },
  form: { gap: spacing.lg, marginTop: spacing.xl },
  label: { color: colors.text, fontWeight: "800" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.lg,
  },
  helper: { color: colors.muted, fontSize: 12, marginTop: 5, lineHeight: 17 },
});
