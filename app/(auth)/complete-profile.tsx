import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import {
  useEffect,
  useState,
} from "react";



import {
  router,
} from "expo-router";

import DateOfBirthField from "@/src/components/DateOfBirthField";
import { isValidBirthDate } from "@/src/utils/birth-date";

import ErrorState from "@/src/components/ErrorState";
import AppButton from "@/src/components/AppButton";
import AppInput from "@/src/components/AppInput";
import Screen from "@/src/components/Screen";

import {
  useAuth,
} from "@/src/features/auth/useAuth";

import {
  createCustomerProfile,
  getCustomer,
} from "@/src/features/customers/customer.service";

import type {
  AuthProvider,
} from "@/src/features/customers/customer.types";

import {
  colors,
  spacing,
} from "@/src/theme/theme";

import {
  getErrorMessage,
} from "@/src/utils/error.utils";


function getProvider(
  providerId?: string
): AuthProvider {

  if (
    providerId === "google.com"
  ) {
    return "google";
  }

  if (
    providerId === "apple.com"
  ) {
    return "apple";
  }

  return "phone";
}


export default function CompleteProfileScreen() {

  const {
    user,
    isInitializing,
  } = useAuth();


  const [
    firstName,
    setFirstName,
  ] = useState("");


  const [
    lastName,
    setLastName,
  ] = useState("");


  const [
    dateOfBirth,
    setDateOfBirth,
  ] = useState("");


  const [
    marketingConsent,
    setMarketingConsent,
  ] = useState(false);


  const [
    loading,
    setLoading,
  ] = useState(false);


  const [
    checkingProfile,
    setCheckingProfile,
  ] = useState(true);



  const [profileError, setProfileError] = useState<unknown>(null);
  const [retryCount, setRetryCount] = useState(0);

  /*
  =====================================================
  CHECK EXISTING CUSTOMER PROFILE
  =====================================================
  */

  useEffect(() => {

    if (
      isInitializing
    ) {
      return;
    }


    if (
      !user
    ) {

      router.replace(
        "/(auth)/login"
      );

      return;
    }


    let active = true;
    const currentUser =
      user;


    async function loadProfile() {

      try {

        const existing =
          await getCustomer(
            currentUser.uid
          );


        if (!active) return;
        if (
          existing
        ) {

          router.replace(
            "/(tabs)"
          );

          return;
        }


        const displayName =
          currentUser.displayName
            ?.trim()
            ?? "";


        const parts =
          displayName
            .split(/\s+/)
            .filter(Boolean);


        if (
          parts.length > 0
        ) {

          setFirstName(
            parts[0]
          );


          if (
            parts.length > 1
          ) {

            setLastName(
              parts
                .slice(1)
                .join(" ")
            );
          }
        }

      } catch (error) {

        if (active) setProfileError(error);

      } finally {

        if (active) setCheckingProfile(false);
      }
    }


    void loadProfile();
    return () => { active = false; };

  }, [
    user,
    isInitializing,
    retryCount,
  ]);



  /*
  =====================================================
  SAVE CUSTOMER PROFILE
  =====================================================
  */

  async function handleContinue() {

    if (
      !user
    ) {
      return;
    }


    if (loading) return;
    if (dateOfBirth && !isValidBirthDate(dateOfBirth)) {
      Alert.alert("Check your birthday", "Choose a valid date that is not in the future.");
      return;
    }

    const currentUser =
      user;


    if (
      firstName.trim().length < 2 || firstName.trim().length > 50
    ) {

      Alert.alert(
        "Check your name",
        "First name must be between 2 and 50 characters."
      );

      return;
    }


    try {

      setLoading(
        true
      );


      const providerId =
        currentUser
          .providerData[0]
          ?.providerId;


      const authProvider =
        getProvider(
          providerId
        );


      await createCustomerProfile({

        uid:
          currentUser.uid,

        firstName:
          firstName.trim(),

        lastName:
          lastName.trim()
            ? lastName.trim()
            : null,

        email:
          currentUser.email,

        phone:
          currentUser.phoneNumber,

        dateOfBirth:
          dateOfBirth || null,

        authProvider,

        marketingConsent,
      });


      router.replace(
        "/(tabs)"
      );

    } catch (error) {

      Alert.alert(
        "Could not save profile",
        getErrorMessage(
          error
        )
      );

    } finally {

      setLoading(
        false
      );
    }
  }



  /*
  =====================================================
  LOADING STATE
  =====================================================
  */

  if (
    isInitializing
    ||
    checkingProfile
  ) {

    return (

      <Screen
        contentContainerStyle={
          styles.center
        }
      >

        <Text
          style={
            styles.loadingText
          }
        >
          Preparing your profile...
        </Text>

      </Screen>
    );
  }



  if (profileError) {
    return <Screen><ErrorState message="We could not check your profile. Please try again." error={profileError} onRetry={() => { setCheckingProfile(true); setProfileError(null); setRetryCount(current => current + 1); }} /></Screen>;
  }

  /*
  =====================================================
  SCREEN
  =====================================================
  */

  return (

    <Screen
      contentContainerStyle={
        styles.screen
      }
    >

      <View
        style={
          styles.header
        }
      >

        <Text
          style={
            styles.brand
          }
        >
          Flore D&apos;Amore
        </Text>


        <Text
          style={
            styles.title
          }
        >
          Complete your profile
        </Text>


        <Text
          style={
            styles.subtitle
          }
        >
          Add a few details so we can
          personalize your offers and
          birthday rewards.
        </Text>

      </View>


      <View
        style={
          styles.form
        }
      >

        <AppInput
          label="First name"
          maxLength={50}
          value={
            firstName
          }
          onChangeText={
            setFirstName
          }
          placeholder="First name"
          autoComplete="given-name"
          autoCapitalize="words"
          editable={!loading}
        />


        <AppInput
          label="Last name (optional)"
          maxLength={50}
          value={
            lastName
          }
          onChangeText={
            setLastName
          }
          placeholder="Last name"
          autoComplete="family-name"
          autoCapitalize="words"
          editable={!loading}
        />


        <DateOfBirthField value={dateOfBirth} onChange={setDateOfBirth} disabled={loading} />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: marketingConsent, disabled: loading }}
          disabled={loading}
          style={
            styles.consentRow
          }
          onPress={
            () =>
              setMarketingConsent(
                current =>
                  !current
              )
          }
        >

          <View
            style={[
              styles.checkbox,

              marketingConsent
              &&
              styles.checkboxSelected,
            ]}
          >

            {
              marketingConsent
              &&
              (
                <Text
                  style={
                    styles.checkmark
                  }
                >
                  ✓
                </Text>
              )
            }

          </View>


          <View
            style={
              styles.consentTextContainer
            }
          >

            <Text
              style={
                styles.consentTitle
              }
            >
              Send me special offers
            </Text>


            <Text
              style={
                styles.consentDescription
              }
            >
              Receive promotions,
              birthday rewards and
              occasional cafe updates.
            </Text>

          </View>

        </Pressable>


        <AppButton
          title="Continue"
          onPress={
            handleContinue
          }
          loading={
            loading
          }
        />

      </View>

    </Screen>
  );
}



const styles =
  StyleSheet.create({

    screen: {
      flexGrow: 1,
      justifyContent: "center",
      gap: 32,
    },

    center: {
      flexGrow: 1,
      alignItems: "center",
      justifyContent: "center",
    },

    loadingText: {
      color: colors.muted,
    },

    header: {
      gap: spacing.md,
    },

    brand: {
      color: colors.primary,
      fontSize: 17,
      fontWeight: "900",
    },

    title: {
      color: colors.text,
      fontSize: 30,
      lineHeight: 37,
      fontWeight: "900",
    },

    subtitle: {
      color: colors.muted,
      lineHeight: 21,
    },

    form: {
      gap: spacing.lg,
    },

    consentRow: {
      flexDirection: "row",
      gap: spacing.md,
      alignItems: "flex-start",
    },

    checkbox: {
      width: 24,
      height: 24,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 7,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
      marginTop: 2,
    },

    checkboxSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },

    checkmark: {
      color: "#FFFFFF",
      fontWeight: "900",
    },

    consentTextContainer: {
      flex: 1,
      gap: 3,
    },

    consentTitle: {
      color: colors.text,
      fontWeight: "800",
    },

    consentDescription: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 18,
    },
  });
