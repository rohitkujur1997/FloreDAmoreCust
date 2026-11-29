import { useLocalSearchParams } from "expo-router";
import { serviceProblem } from "@/src/utils/service-error";
import { Ionicons } from "@expo/vector-icons";
import { goBack } from "@/src/utils/navigation";
import { useSubscription } from "@/src/hooks/useSubscription";
import { useNow } from "@/src/hooks/useNow";

import {
  useWindowDimensions,
  StyleSheet,
  Text,
  View,
} from "react-native";



import QRCode from "react-native-qrcode-svg";


import AppButton from "@/src/components/AppButton";

import LoadingScreen from "@/src/components/LoadingScreen";

import Screen from "@/src/components/Screen";


import {
  useAuth,
} from "@/src/features/auth/useAuth";

import {
  subscribeToCoupon,
} from "@/src/features/coupons/coupon.service";



import {
  buildCouponQrValue,
  getEffectiveCouponStatus,
} from "@/src/features/coupons/coupon.utils";


import {
  colors,
  spacing,
} from "@/src/theme/theme";

import {
  formatDate,
  formatDateTime,
} from "@/src/utils/date.utils";


const subscribe = (key: string, next: Parameters<typeof subscribeToCoupon>[1], fail: (error: Error) => void) => subscribeToCoupon(key.substring(key.indexOf("/") + 1), next, fail);
export default function CouponDetailsScreen() {
  const { couponId } = useLocalSearchParams<{ couponId: string }>();
  const { width } = useWindowDimensions();

  const {
    user,
  } =
    useAuth();


  const { value: coupon, loading, error } = useSubscription(couponId && user ? `${user.uid}/${couponId}` : null, null, subscribe);
  const now = useNow();

  if (
    loading
  ) {

    return (
      <LoadingScreen />
    );
  }


  /*
   * Even though the old public coupon website
   * requires direct document get access,
   * the Customer App must never display a coupon
   * belonging to another customer.
   */
  if (
    !coupon
    ||
    !user
    ||
    coupon.customerId
      !== user.uid
  ) {

    return (
      <Screen contentContainerStyle={styles.screen}>

        <Text
          style={
            styles.title
          }
        >
          Coupon unavailable
        </Text>


        <Text
          style={
            styles.body
          }
        >

          {
            serviceProblem(error)?.message
            ??
            "This coupon does not exist or is not assigned to your account."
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


  const status =
    getEffectiveCouponStatus(
      coupon, now
    );

  const qrValue =
    buildCouponQrValue(
      coupon
    );

  return (
    <Screen contentContainerStyle={styles.screen}>

      <Text
        style={
          styles.brand
        }
      >
        Flore D’Amore
      </Text>


      <Text
        style={
          styles.title
        }
      >
        {
          coupon.offerLabel
        }
      </Text>


      <Text
        style={
          styles.displayCode
        }
      >
        {
          coupon.displayCode
        }
      </Text>


      <View
        style={[
          styles.statusBadge,

          status
            === "available"
            &&
            styles.availableBadge,

          status
            === "redeemed"
            &&
            styles.redeemedBadge,

          status
            === "expired"
            &&
            styles.expiredBadge,
        ]}
      >

        <Text
          style={
            styles.statusText
          }
        >
          {
            status.toUpperCase()
          }
        </Text>

      </View>


      {
        status
          === "available"
        ? (

          <View
            style={
              styles.qrCard
            }
          >

            <View style={styles.qrHeading}>
              <Ionicons name="flower-outline" size={24} color={colors.inkMuted} />
              <Text style={styles.qrKicker}>A LITTLE TREAT, WITH AMORE</Text>
            </View>
            <View style={styles.qrFrame}>
            {qrValue ? (
              <QRCode
                value={qrValue}
                size={Math.min(220, Math.max(120, width - 116))}
              />
            ) : (
              <Text>
                QR code unavailable
              </Text>
            )}
            </View>

            <Text
              style={
                styles.qrCode
              }
            >
              {
                coupon.displayCode
              }
            </Text>


            <Text
              style={
                styles.qrHelp
              }
            >
              Show this QR to our staff when you’re ready to redeem.
            </Text>


            <Text
              style={
                styles.qrWarning
              }
            >
              Coupon can be redeemed only once.
            </Text>

          </View>

        )
        : (

          <View
            style={
              styles.card
            }
          >

            <Text
              style={
                styles.cardTitle
              }
            >

              {
                status
                  === "redeemed"
                ? "Coupon used"
                : status
                    === "disabled"
                  ? "Coupon disabled"
                  : status === "not_started" ? "Coupon starts soon" : "Coupon expired"
              }

            </Text>


            {
              status
                === "redeemed"
              &&
              coupon.redeemedAt
              &&
              (

                <Text
                  style={
                    styles.body
                  }
                >
                  Redeemed {
                    formatDateTime(
                      coupon.redeemedAt
                    )
                  }
                </Text>

              )
            }

          </View>

        )
      }


      <View
        style={
          styles.card
        }
      >

        <Text
          style={
            styles.cardTitle
          }
        >
          Offer details
        </Text>


        <View
          style={
            styles.detailRow
          }
        >

          <Text
            style={
              styles.detailLabel
            }
          >
            Offer
          </Text>

          <Text
            style={
              styles.detailValue
            }
          >
            {
              coupon.offerLabel
            }
          </Text>

        </View>


        <View
          style={
            styles.detailRow
          }
        >

          <Text
            style={
              styles.detailLabel
            }
          >
            Minimum order
          </Text>

          <Text
            style={
              styles.detailValue
            }
          >
            ₹{
              coupon.minimumOrderAmount
            }
          </Text>

        </View>


        <View
          style={
            styles.detailRow
          }
        >

          <Text
            style={
              styles.detailLabel
            }
          >
            Expires
          </Text>

          <Text
            style={
              styles.detailValue
            }
          >
            {
              formatDate(
                coupon.expiresAt
              )
            }
          </Text>

        </View>


        {
          coupon.source
          &&
          (

            <View
              style={
                styles.detailRow
              }
            >

              <Text
                style={
                  styles.detailLabel
                }
              >
                Type
              </Text>

              <Text
                style={
                  styles.detailValue
                }
              >
                {
                  coupon.source
                }
              </Text>

            </View>

          )
        }

      </View>


      {
        coupon.terms
        &&
        (

          <View
            style={
              styles.card
            }
          >

            <Text
              style={
                styles.cardTitle
              }
            >
              Terms & Conditions
            </Text>


            <Text
              style={
                styles.body
              }
            >
              {
                coupon.terms
              }
            </Text>

          </View>

        )
      }


      <AppButton
        title="Back"
        variant="secondary"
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

    screen: {
      gap:
        spacing.lg,
    },


    brand: {
      color:
        colors.primary,

      fontWeight:
        "900",

      fontSize:
        15,
    },


    title: {
      color:
        colors.text,

      fontSize:
        28,

      fontWeight:
        "900",
    },


    displayCode: {
      color:
        colors.primary,

      fontWeight:
        "900",

      fontSize:
        17,

      letterSpacing:
        1,
    },


    statusBadge: {
      alignSelf:
        "flex-start",

      paddingHorizontal:
        12,

      paddingVertical:
        7,

      borderRadius:
        999,
    },


    availableBadge: {
      backgroundColor:
        "#1E5635",
    },


    redeemedBadge: {
      backgroundColor:
        "#324A3C",
    },


    expiredBadge: {
      backgroundColor:
        "#532D2D",
    },


    statusText: {
      color:
        colors.white,

      fontWeight:
        "900",

      fontSize:
        11,
    },


    qrHeading: { alignItems: "center", gap: 8, marginBottom: 20 },
    qrKicker: { color: colors.inkMuted, fontSize: 10, letterSpacing: 1.5, fontWeight: "800", textAlign: "center" },
    qrFrame: { padding: 14, backgroundColor: colors.white, borderRadius: 14 },
    qrCard: {
      backgroundColor:
        colors.cream,

      borderRadius:
        22,

      alignItems:
        "center",

      padding:
        spacing.xl,
    },


    qrCode: {
      color:
        colors.black,

      fontWeight:
        "900",

      fontSize:
        18,

      letterSpacing:
        1,

      marginTop:
        18,
    },


    qrHelp: {
      color:
        "#505050",

      textAlign:
        "center",

      marginTop:
        8,

      fontWeight:
        "700",
    },


    qrWarning: {
      color:
        "#777777",

      textAlign:
        "center",

      marginTop:
        5,

      fontSize:
        12,
    },


    card: {
      backgroundColor:
        colors.surface,

      borderWidth:
        1,

      borderColor:
        colors.border,

      borderRadius:
        16,

      padding:
        spacing.lg,

      gap:
        spacing.md,
    },


    cardTitle: {
      color:
        colors.text,

      fontSize:
        17,

      fontWeight:
        "900",
    },


    body: {
      color:
        colors.muted,

      lineHeight:
        20,
    },


    detailRow: {
      flexDirection:
        "row",

      justifyContent:
        "space-between",

      gap:
        spacing.lg,
    },


    detailLabel: {
      color:
        colors.muted,

      flex:
        1,
    },


    detailValue: {
      color:
        colors.text,

      fontWeight:
        "800",

      textAlign:
        "right",

      flex:
        1,
    },
  });