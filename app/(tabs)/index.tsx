import NotificationBell from "@/src/components/navigation/NotificationBell";
import BranchPicker from "@/src/components/BranchPicker";
import OfferCard from "@/src/components/OfferCard";
import ErrorState from "@/src/components/ErrorState";
import CafeIllustration from "@/src/components/CafeIllustration";
import { Ionicons } from "@expo/vector-icons";
import LoadingScreen from "@/src/components/LoadingScreen";
import Screen from "@/src/components/Screen";
import { useCoupons } from "@/src/features/coupons/useCoupons";
import { useCustomer } from "@/src/features/customers/useCustomer";
import { useNotifications } from "@/src/features/notifications/useNotifications";
import { useOffers } from "@/src/features/offers/useOffers";
import { useOrders } from "@/src/features/orders/useOrders";
import { colors, spacing } from "@/src/theme/theme";
import { formatCurrency } from "@/src/utils/currency.utils";
import { formatDate } from "@/src/utils/date.utils";
import { router } from "expo-router";
import { Platform, Pressable, ScrollView, useWindowDimensions, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const offerWidth = Math.min(width - 64, 350);
  const { customer, loading: customerLoading } = useCustomer();
  const { available, loading: couponLoading } = useCoupons();
  const { active, upcoming, loading: offerLoading, error: offerError } = useOffers();
  const { orders, loading: orderLoading, error: orderError } = useOrders();
  const { notifications, loading: notificationLoading } = useNotifications();

  if (customerLoading || couponLoading || offerLoading || orderLoading) {
    return <LoadingScreen />;
  }

  const featuredCoupon = [...available].sort((a, b) => (a.expiresAt?.toMillis() ?? Infinity) - (b.expiresAt?.toMillis() ?? Infinity))[0];
  const recentOrder = orders[0];

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Flore D’Amore</Text>
          <Text style={styles.title}>
            Hello{customer?.firstName ? `, ${customer.firstName}` : ""} 👋
          </Text>
        </View>

        <NotificationBell unreadIds={notifications.filter(item => !item.readAt).map(item => item.id)} loading={notificationLoading} style={styles.notificationBadge} countStyle={styles.notificationText} />
      </View>

      <BranchPicker />
      <View style={styles.cafeHero}>
        <View style={styles.heroArtwork}><CafeIllustration /></View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroKicker}>A LITTLE PAUSE. A LOT OF AMORE.</Text>
          <Text style={styles.heroHeadline}>Good coffee,{"\n"}brighter days.</Text>
          <Text style={styles.heroCaption}>Make a little time for something lovely.</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
        onPress={() => {
          if (featuredCoupon) {
            router.push(`/coupon/${featuredCoupon.id}`);
          } else {
            router.push("/(tabs)/coupons");
          }
        }}
      >
        <View style={styles.rewardHeading}><Ionicons name="gift-outline" size={22} color={colors.background} /><Text style={styles.rewardEyebrow}>A LITTLE SOMETHING FOR YOU</Text><Ionicons name="arrow-forward" size={20} color={colors.background} /></View>
        <Text style={styles.heroValue}>{available.length ? `${available.length} ${available.length === 1 ? "treat" : "treats"} waiting` : "Your next treat awaits"}</Text>
        <Text style={styles.heroBody}>
          {featuredCoupon?.expiresAt
            ? `Next coupon expires ${formatDate(featuredCoupon.expiresAt)}`
            : featuredCoupon ? "Ready whenever you fancy a little treat." : "Your personal coupons will find a home here."}
        </Text>
      </Pressable>

      <Pressable accessibilityRole="button" style={({ pressed }) => [styles.menuBanner, pressed && styles.pressed]} onPress={() => router.push("/(tabs)/menu")}>
        <View style={styles.menuIcon}><Ionicons name="restaurant-outline" size={25} color={colors.background} /></View>
        <View style={{ flex: 1 }}><Text style={styles.rowTitle}>Find your next favourite</Text><Text style={styles.rowBody}>Explore the café menu</Text></View>
        <Ionicons name="arrow-forward" size={22} color={colors.primary} />
      </Pressable>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Featured for you{active.length > 0 ? ` · ${active.length}` : ""}</Text>
        <Pressable accessibilityRole="button" style={styles.sectionLink} onPress={() => router.push("/(tabs)/offers")}><Text style={styles.link}>See all</Text></Pressable>
      </View>
      {offerError ? <ErrorState error={offerError} message="Offers couldn’t load. Please reconnect and try again." /> : active.length > 0 ? <>
        {active.length > 1 && <Text style={styles.carouselHint}>Swipe to discover all {active.length} live offers</Text>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={offerWidth + 14} decelerationRate="fast" contentContainerStyle={styles.offerRail}>
          {active.map(offer => <View key={offer.id} style={{ width: active.length === 1 ? width - 32 : offerWidth }}><OfferCard offer={offer} /></View>)}
        </ScrollView>
      </> : <Text style={styles.emptyText}>Fresh offers are brewing. Check back for your next little treat.</Text>}

      {upcoming.length > 0 && <>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>On the horizon · {upcoming.length}</Text></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.offerRail}>
          {upcoming.map(offer => <View key={offer.id} style={{ width: offerWidth }}><OfferCard offer={offer} upcoming /></View>)}
        </ScrollView>
      </>}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent order</Text>
        <Pressable onPress={() => router.push("/(tabs)/orders")}>
          <Text style={styles.link}>See all</Text>
        </Pressable>
      </View>

      {recentOrder ? (
        <Pressable
          style={styles.rowCard}
          onPress={() => router.push(`/order/${recentOrder.id}`)}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>
              {formatCurrency(recentOrder.totalAmount)}
            </Text>
            <Text style={styles.rowBody}>
              Order #{recentOrder.orderNumber} • {formatDate(recentOrder.createdAt)}
            </Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ) : (
        <View style={styles.card}>
          <Ionicons name="cafe-outline" size={28} color={colors.primary} />
          <Text style={styles.cardTitle}>{orderError ? "A little trouble loading" : "Your café moments start here"}</Text>
          <Text style={styles.cardBody}>{orderError ? "Order history is unavailable. Tap See all to retry." : "Your receipt will appear here when our team links your visit to your account or personal coupon."}</Text>
          {!orderError && <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/offers")} style={styles.exploreButton}><Text style={styles.link}>Explore offers  →</Text></Pressable>}
        </View>
      )}
      {!customer?.pushNotificationsEnabled && <Pressable accessibilityRole="button" style={styles.rowCard} onPress={() => router.push("/notification-settings")}>
        <Ionicons name="notifications-outline" size={22} color={colors.primary} />
        <View style={{ flex: 1, marginLeft: 12 }}><Text style={styles.rowTitle}>Never miss a little treat</Text><Text style={styles.rowBody}>Choose your reward alerts</Text></View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  menuBanner: { flexDirection: "row", alignItems: "center", gap: 14, padding: 18, borderWidth: 1, borderColor: colors.border, borderRadius: 22, backgroundColor: colors.surface, marginBottom: 8 },
  menuIcon: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  sectionLink: { minHeight: 44, justifyContent: "center", paddingLeft: 12 },
  offerRail: { gap: 14, paddingBottom: 8 },
  carouselHint: { color: colors.muted, fontSize: 12, marginBottom: 12 },
  cafeHero: { backgroundColor: colors.cream, borderRadius: 26, overflow: "hidden", marginBottom: 18 },
  heroArtwork: { height: 195 },
  heroCopy: { padding: 24, paddingTop: 18 },
  heroKicker: { color: colors.inkMuted, fontSize: 10, fontWeight: "800", letterSpacing: 1.8 },
  heroHeadline: { color: colors.background, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 36, lineHeight: 41, marginTop: 10 },
  heroCaption: { color: colors.inkMuted, fontSize: 14, lineHeight: 21, marginTop: 10 },
  rewardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  rewardEyebrow: { color: colors.background, flex: 1, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  pressed: { opacity: 0.8 },
  exploreButton: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", marginTop: 8 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.xl,
  },
  eyebrow: { color: colors.primary, fontWeight: "900", fontSize: 14 },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 4,
  },
  notificationBadge: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 44,
  },
  notificationText: { color: colors.text, fontWeight: "800" },
  heroCard: {
    borderRadius: 22,
    backgroundColor: colors.primary,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  card: {
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  cardEyebrow: {
    color: colors.primary,
    flexShrink: 1,
    opacity: 0.75,
    fontWeight: "900",
    fontSize: 12,
  },
  heroValue: {
    color: colors.background,
    fontSize: 30,
    fontWeight: "900",
    marginTop: 8,
  },
  heroBody: {
    color: colors.background,
    opacity: 0.8,
    marginTop: 8,
    lineHeight: 20,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
    marginTop: 7,
  },
  cardBody: { color: colors.muted, marginTop: 7, lineHeight: 20 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: { color: colors.text, fontSize: 19, fontWeight: "900" },
  link: { color: colors.primary, fontWeight: "800" },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.md,
  },
  rowTitle: { color: colors.text, fontWeight: "900", fontSize: 16 },
  rowBody: { color: colors.muted, marginTop: 5 },
  chevron: { color: colors.primary, fontSize: 30 },
  emptyText: { color: colors.muted },
});
