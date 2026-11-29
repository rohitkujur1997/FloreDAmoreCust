import { useBranches } from "@/src/features/branches/BranchProvider";
import SectionIntro from "@/src/components/SectionIntro";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import AppButton from "@/src/components/AppButton";
import ErrorState from "@/src/components/ErrorState";
import Screen from "@/src/components/Screen";
import LoadingScreen from "@/src/components/LoadingScreen";
import { useOrders } from "@/src/features/orders/useOrders";
import { formatCurrency } from "@/src/utils/currency.utils";
import { formatDateTime } from "@/src/utils/date.utils";
import { colors } from "@/src/theme/theme";

export default function OrdersScreen() {
  const { receiptName } = useBranches();
  const { orders, loading, error, page, hasNext, hasPrevious, next, previous, refresh, retry } = useOrders();
  return <Screen>
    <SectionIntro title="Café moments." description="A little history of the things you enjoyed and the savings along the way." icon="receipt-outline" />
    <Pressable accessibilityRole="button" accessibilityLabel="Refresh order history" disabled={loading} onPress={refresh} style={styles.refreshAction}>
      <Ionicons name="refresh-outline" size={18} color={colors.primary} /><Text style={styles.receiptText}>Refresh receipts</Text>
    </Pressable>
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>ORDER HISTORY</Text>
      <Text style={styles.page}>Page {page}</Text>
    </View>
    {loading ? <View style={styles.loading}><LoadingScreen /></View> : error ? <ErrorState error={error} message="Unable to load order history. Please try again." onRetry={retry} /> : orders.length === 0 ? <View style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name="receipt-outline" size={30} color={colors.primary} /></View>
      <Text style={styles.emptyTitle}>Your next visit starts a story</Text>
      <Text style={styles.emptyBody}>Your paid café orders appear here when staff select your customer account during billing or redeem your personal coupon.</Text>
      <AppButton title="Explore offers" onPress={() => router.navigate("/(tabs)/offers")} />
    </View> : <View style={styles.list}>{orders.map(order => {
      const count = order.items.reduce((total, item) => total + item.quantity, 0);
      const summary = order.items.slice(0, 2).map(item => `${item.quantity} × ${item.name}`).join(" · ");
      return <Pressable key={order.id} accessibilityRole="button" accessibilityLabel={`View order ${order.orderNumber}, ${formatCurrency(order.totalAmount)}`} onPress={() => router.push({ pathname: "/order/[orderId]", params: { orderId: order.id } })} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        <View style={styles.row}>
          <Text style={styles.order}>Order #{order.orderNumber}</Text>
          <View style={styles.badge}><Ionicons name="checkmark-circle" size={13} color={colors.success} /><Text style={styles.badgeText}>Paid</Text></View>
        </View>
        <Text style={styles.date}>{receiptName(order.businessId)}</Text>
        <Text style={styles.date}>{formatDateTime(order.createdAt)}</Text>
        <Text style={styles.items} numberOfLines={2}>{summary}{order.items.length > 2 ? ` + ${order.items.length - 2} more` : ""}</Text>
        {(order.couponId || order.couponCode || order.offerLabel || order.discountAmount > 0) && <View style={styles.reward}>
          <Ionicons name="ticket-outline" size={16} color={colors.primary} />
          <Text style={styles.rewardText} numberOfLines={1}>{order.couponCode || order.offerLabel || (order.couponId ? "Coupon applied" : "Discount applied")}</Text>
          {order.discountAmount > 0 && <Text style={styles.savings}>Saved {formatCurrency(order.discountAmount)}</Text>}
        </View>}
        <View style={styles.footer}>
          <View><Text style={styles.total}>{formatCurrency(order.totalAmount)}</Text><Text style={styles.count}>{count} {count === 1 ? "item" : "items"}</Text></View>
          <View style={styles.receipt}><Text style={[styles.receiptText, { color: colors.background }]}>View receipt</Text><Ionicons name="chevron-forward" size={17} color={colors.background} /></View>
        </View>
      </Pressable>;
    })}</View>}
    {!loading && !error && (hasPrevious || hasNext) && <View style={styles.pagination}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous page" accessibilityState={{ disabled: !hasPrevious }} disabled={!hasPrevious} onPress={previous} style={[styles.pageButton, !hasPrevious && styles.disabled]}><Ionicons name="chevron-back" size={18} color={colors.primary} /><Text style={styles.receiptText}>Previous</Text></Pressable>
      <Text style={styles.page}>{page}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next page" accessibilityState={{ disabled: !hasNext }} disabled={!hasNext} onPress={next} style={[styles.pageButton, !hasNext && styles.disabled]}><Text style={styles.receiptText}>Next</Text><Ionicons name="chevron-forward" size={18} color={colors.primary} /></Pressable>
    </View>}
    <Text style={styles.note}>Paid orders linked to your customer account appear here, with or without a coupon.</Text>
  </Screen>;
}
const styles = StyleSheet.create({
  refreshAction: { alignSelf: "flex-end", flexDirection: "row", gap: 8, alignItems: "center", minHeight: 44 },
  heading: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  headingText: { flex: 1 },
  brand: { color: colors.primary, fontSize: 11, fontWeight: "700", letterSpacing: 2.4 },
  title: { color: colors.text, fontSize: 30, fontWeight: "700", marginTop: 8 },
  refresh: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  intro: { color: colors.muted, lineHeight: 21, marginTop: 12 },
  section: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 30, marginBottom: 16 },
  sectionTitle: { color: colors.muted, letterSpacing: 1.6, fontSize: 10, fontWeight: "700" },
  page: { color: colors.muted, fontSize: 12 },
  list: { gap: 16 },
  card: { padding: 20, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.75 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  order: { color: colors.text, fontSize: 20, fontWeight: "700", flex: 1 },
  badge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.surfaceAlt, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 99 },
  badgeText: { color: colors.success, fontSize: 11, fontWeight: "700" },
  date: { color: colors.muted, fontSize: 12, marginTop: 9 },
  items: { color: colors.text, fontSize: 14, lineHeight: 22, marginTop: 18 },
  reward: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7, marginTop: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  rewardText: { color: colors.primary, flexGrow: 1, flexShrink: 1, fontSize: 12 },
  savings: { color: colors.success, fontSize: 12, fontWeight: "600" },
  footer: { backgroundColor: colors.cream, padding: 16, borderRadius: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 17, gap: 12 },
  total: { color: colors.background, fontSize: 23, fontWeight: "700" },
  count: { color: colors.inkMuted, fontSize: 12, marginTop: 4 },
  receipt: { flexDirection: "row", alignItems: "center", gap: 3 },
  receiptText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  pagination: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24 },
  pageButton: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  disabled: { opacity: 0.35 },
  note: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 24 },
  loading: { height: 220 },
  empty: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 24, gap: 16 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surfaceAlt, justifyContent: "center", alignItems: "center" },
  emptyTitle: { color: colors.text, fontSize: 22, fontWeight: "600" },
  emptyBody: { color: colors.muted, lineHeight: 22 },
});
