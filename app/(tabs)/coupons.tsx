import { hapticSelection } from "@/src/utils/haptics";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import AppButton from "@/src/components/AppButton";
import EmptyState from "@/src/components/EmptyState";
import ErrorState from "@/src/components/ErrorState";
import LoadingScreen from "@/src/components/LoadingScreen";
import Screen from "@/src/components/Screen";
import SectionIntro from "@/src/components/SectionIntro";
import { useCoupons } from "@/src/features/coupons/useCoupons";
import { formatDate } from "@/src/utils/date.utils";
import { colors } from "@/src/theme/theme";

type Tab = "available" | "redeemed" | "expired";
export default function CouponsScreen() {
  const [tab, setTab] = useState<Tab>("available");
  const { available, redeemed, expired, loading, error } = useCoupons();
  if (loading) return <LoadingScreen />;
  const groups = { available, redeemed, expired };
  const items = groups[tab];
  return <Screen>
    <SectionIntro eyebrow="YOUR LITTLE REWARDS" title="Saved for you." description="Pick a treat, show your QR at the café, and enjoy a little something on us." icon="ticket-outline" />
    {error ? <ErrorState error={error} message={error.message} /> : <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {(["available", "redeemed", "expired"] as Tab[]).map(item => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: tab === item }} onPress={() => { if (tab !== item) void hapticSelection(); setTab(item); }} style={[styles.tab, tab === item && styles.activeTab]}>
          <Text style={[styles.tabText, tab === item && styles.activeTabText]}>{item.charAt(0).toUpperCase() + item.slice(1)} · {groups[item].length}</Text>
        </Pressable>)}
      </ScrollView>
      {items.length === 0 ? <View style={styles.empty}>
        <EmptyState title={tab === "available" ? "Your next treat is waiting to be found" : tab === "redeemed" ? "A little history of happy moments" : "No expired treats"} message={tab === "available" ? "Discover the latest offers and claim a coupon for your next visit." : `Your ${tab} coupons will appear here.`} />
        {tab === "available" && <AppButton title="Discover offers" onPress={() => router.navigate("/(tabs)/offers")} />}
      </View> : <View style={styles.list}>{items.map(coupon => <Pressable key={coupon.id} accessibilityRole="button" accessibilityLabel={`${coupon.offerLabel}, ${tab}. View coupon`} onPress={() => router.push(`/coupon/${coupon.id}`)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
        <View style={[styles.ticketTop, tab !== "available" && styles.usedTop]}>
          <View style={styles.row}><Ionicons name={tab === "available" ? "gift-outline" : "ticket-outline"} size={24} color={colors.background} /><Text style={styles.badge}>{tab === "available" ? "READY FOR YOUR NEXT VISIT" : tab.toUpperCase()}</Text></View>
          <Text style={styles.offer}>{coupon.offerLabel}</Text>
          <Text style={styles.meta}>{tab === "redeemed" ? coupon.redeemedAt ? `Enjoyed ${formatDate(coupon.redeemedAt)}` : "Redeemed" : coupon.expiresAt ? `Expires ${formatDate(coupon.expiresAt)}` : "No expiry date"}</Text>
        </View>
        <View style={styles.ticketBottom}><View style={styles.codeBlock}><Text style={styles.codeLabel}>YOUR COUPON</Text><Text style={styles.code}>{coupon.displayCode}</Text></View><View style={styles.qr}><Ionicons name={tab === "available" ? "qr-code-outline" : "arrow-forward"} size={24} color={colors.primary} /></View></View>
      </Pressable>)}</View>}
    </>}
  </Screen>;
}
const styles = StyleSheet.create({
  tabs: { gap: 8, paddingBottom: 22 },
  tab: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.surface, justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  activeTab: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { color: colors.muted, fontWeight: "700", fontSize: 12 },
  activeTabText: { color: colors.background },
  list: { gap: 18 },
  empty: { gap: 16 },
  card: { borderRadius: 22, overflow: "hidden", borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  ticketTop: { padding: 22, backgroundColor: colors.cream },
  usedTop: { backgroundColor: "#D5D5BB" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: { flex: 1, color: colors.inkMuted, fontSize: 10, letterSpacing: 1, fontWeight: "800" },
  offer: { color: colors.background, fontSize: 24, fontWeight: "700", marginTop: 20 },
  meta: { color: colors.inkMuted, marginTop: 10, fontSize: 13 },
  ticketBottom: { padding: 20, borderTopWidth: 1, borderStyle: "dashed", borderColor: colors.primaryDark, flexDirection: "row", alignItems: "center", gap: 12 },
  codeBlock: { flex: 1 },
  codeLabel: { color: colors.muted, fontSize: 9, letterSpacing: 1.5 },
  code: { color: colors.primary, fontWeight: "700", marginTop: 6, letterSpacing: 1 },
  qr: { width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceAlt, borderRadius: 14 },
});
