import { Alert, StyleSheet, Text, View } from "react-native";
import { hapticError, hapticSuccess } from "@/src/utils/haptics";
import { serviceProblem } from "@/src/utils/service-error";
import SectionIntro from "@/src/components/SectionIntro";
import { goBack } from "@/src/utils/navigation";
import { useSubscription } from "@/src/hooks/useSubscription";
import { useNow } from "@/src/hooks/useNow";
import AppButton from "@/src/components/AppButton";
import LoadingScreen from "@/src/components/LoadingScreen";
import Screen from "@/src/components/Screen";

import { APP_CONFIG } from "@/src/constants/config";

import { useAuth } from "@/src/features/auth/useAuth";

import {
  claimCampaignOffer,
} from "@/src/features/offers/offer-claim.service";

import type {
  Campaign,
} from "@/src/features/offers/offer.types";

import { db } from "@/src/firebase/firestore";

import {
  colors,
  spacing,
} from "@/src/theme/theme";

import {
  formatCurrency,
} from "@/src/utils/currency.utils";

import {
  formatDate,
} from "@/src/utils/date.utils";

import {
  router,
  useLocalSearchParams,
} from "expo-router";

import {
  doc,
  onSnapshot,
} from "firebase/firestore";

import {
  useMemo,
  useState,
} from "react";




function subscribe(key: string, next: (offer: Campaign | null) => void, fail: (error: Error) => void) {
  const id = key.substring(key.indexOf("/") + 1);
  return onSnapshot(doc(db, "businesses", APP_CONFIG.businessId, "campaigns", id), snapshot => {
    next(snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } as Campaign : null);
  }, fail);
}

export default function OfferDetailsScreen() {

  const now = useNow();
  const {
    offerId,
  } =
    useLocalSearchParams<{
      offerId: string;
    }>();


  const {
    user,
  } =
    useAuth();


  const [claiming, setClaiming] = useState(false);
  const { value: offer, loading, error: loadError } = useSubscription(
    offerId && user ? `${user.uid}/${offerId}` : null, null, subscribe
  );
  const error = loadError ? serviceProblem(loadError)?.message ?? "Unable to load this offer." : null;

  const claimState =
    useMemo(
      () => {

        if (!offer) {

          return {
            allowed:
              false,

            message:
              "",
          };
        }





        const startsAt =
          offer.validFrom
            .toMillis();


        const endsAt =
          offer.validUntil
            .toMillis();


        if (
          offer.audience !==
          "public"
        ) {

          return {
            allowed:
              false,

            message:
              "This offer is not publicly claimable.",
          };
        }


        if (
          offer.status ===
            "cancelled"
          ||
          offer.status ===
            "ended"
          ||
          offer.status ===
            "paused"
        ) {

          return {
            allowed:
              false,

            message:
              "This offer is no longer available.",
          };
        }


        if (
          startsAt >
          now
        ) {

          return {
            allowed:
              false,

            message:
              `Available from ${formatDate(
                offer.validFrom
              )}.`,
          };
        }


        if (
          endsAt <
          now
        ) {

          return {
            allowed:
              false,

            message:
              "This offer has expired.",
          };
        }


        if (
          offer.status !==
          "active"
        ) {

          return {
            allowed:
              false,

            message:
              "This offer is not currently active.",
          };
        }


        return {
          allowed:
            true,

          message:
            "Claim this offer and it will appear in My Coupons.",
        };

      },

      [
        offer, now,
      ]
    );


  /*
   * =====================================================
   * CLAIM OFFER
   * =====================================================
   */

  async function handleClaim() {
    if (!user) {
      Alert.alert("Sign in required", "Please sign in before claiming this offer.");
      return;
    }
    if (!offer || !claimState.allowed) return;
    try {
      setClaiming(true);
      const result = await claimCampaignOffer(user.uid, offer);
      if (result.alreadyClaimed) {
        await hapticSuccess();
        Alert.alert("Already claimed", "You already claimed this offer.", [{ text: "View Coupon", onPress: () => router.push(`/coupon/${result.couponToken}`) }]);
        return;
      }
      void hapticSuccess();
      Alert.alert("Offer claimed", "Your coupon is now available in My Coupons.", [{ text: "View Coupon", onPress: () => router.push(`/coupon/${result.couponToken}`) }]);
    } catch (claimError) {
      await hapticError();
      console.error("Unable to claim offer:", claimError);
      Alert.alert("Unable to claim offer", serviceProblem(claimError)?.message ?? (claimError instanceof Error ? claimError.message : "Please try again."));
    } finally { setClaiming(false); }
  }

  /*
   * =====================================================
   * STATES
   * =====================================================
   */

  if (
    loading && !!offerId
  ) {

    return (
      <LoadingScreen />
    );
  }


  if (
    !offer
  ) {

    return (
      <Screen>

        <Text
          style={
            styles.title
          }
        >
          Offer not found
        </Text>


        <Text
          style={
            styles.body
          }
        >
          {
            error ??
            "This offer is unavailable."
          }
        </Text>


        <AppButton
          title="Back"
          onPress={
            () =>
              goBack()
          }
        />

      </Screen>
    );
  }


  /*
   * =====================================================
   * UI
   * =====================================================
   */

  return (
    <Screen
      contentContainerStyle={
        styles.screen
      }
    >

      <SectionIntro eyebrow="A LITTLE MORE AMORE" title={offer.offerTitle} description={offer.offerDescription || "Make your next café visit a little sweeter."} icon="sparkles-outline" />

      <View
        style={
          styles.card
        }
      >

        <Text
          style={
            styles.discount
          }
        >
          {
            offer.discountType ===
              "percentage"
              ? `${offer.discountValue}% OFF`
              : `${formatCurrency(
                  offer.discountValue
                )} OFF`
          }
        </Text>


        <Text
          style={
            styles.item
          }
        >
          Starts:{" "}
          {
            formatDate(
              offer.validFrom
            )
          }
        </Text>


        <Text
          style={
            styles.item
          }
        >
          Ends:{" "}
          {
            formatDate(
              offer.validUntil
            )
          }
        </Text>


        {
          offer.minimumOrder >
            0
          &&
          (

            <Text
              style={
                styles.item
              }
            >
              Minimum order:{" "}
              {
                formatCurrency(
                  offer.minimumOrder
                )
              }
            </Text>

          )
        }

      </View>


      <View style={styles.journey}>
        <Text style={styles.journeyText}>01  Discover</Text><Text style={styles.journeyText}>02  Claim</Text><Text style={styles.journeyText}>03  Show QR</Text>
      </View>
      <View
        style={
          styles.claimCard
        }
      >

        <Text
          style={
            styles.claimTitle
          }
        >
          Get this offer
        </Text>


        <Text
          style={
            styles.body
          }
        >
          {
            claimState.message
          }
        </Text>


        <AppButton
          title={
            claiming
              ? "Claiming..."
              : "Claim Offer"
          }
          disabled={
            claiming
            ||
            !claimState.allowed
          }
          onPress={
            handleClaim
          }
        />

      </View>


      <AppButton
        title="Back"
        variant="secondary"
        disabled={
          claiming
        }
        onPress={
          () =>
            goBack()
        }
      />

    </Screen>
  );
}


const styles =
  StyleSheet.create({

    journey: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 12, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
    journeyText: { color: colors.primary, fontSize: 12, fontWeight: "600" },
    screen: {
      gap:
        spacing.lg,
    },


    brand: {
      color:
        colors.primary,

      fontWeight:
        "900",
    },


    title: {
      color:
        colors.text,

      fontSize:
        30,

      fontWeight:
        "900",
    },


    body: {
      color:
        colors.muted,

      lineHeight:
        22,
    },


    card: {
      backgroundColor:
        colors.surface,

      borderWidth:
        1,

      borderColor:
        colors.border,

      borderRadius:
        18,

      padding:
        spacing.lg,

      gap:
        spacing.sm,
    },


    discount: {
      color:
        colors.primary,

      fontSize:
        24,

      fontWeight:
        "900",

      marginBottom:
        spacing.sm,
    },


    item: {
      color:
        colors.muted,

      lineHeight:
        20,
    },


    claimCard: {
      backgroundColor:
        colors.surface,

      borderWidth:
        1,

      borderColor:
        colors.primary,

      borderRadius:
        18,

      padding:
        spacing.lg,

      gap:
        spacing.md,
    },


    claimTitle: {
      color:
        colors.text,

      fontSize:
        18,

      fontWeight:
        "900",
    },
  });