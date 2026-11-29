import { serviceProblem } from "@/src/utils/service-error";
import { useBranches } from "@/src/features/branches/BranchProvider";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getCustomerOrder } from "@/src/features/orders/order.service";
import Screen from "@/src/components/Screen";
import LoadingScreen from "@/src/components/LoadingScreen";
import AppButton from "@/src/components/AppButton";
import type { Order } from "@/src/features/orders/order.types";
import { useAuth } from "@/src/features/auth/useAuth";
import { formatCurrency } from "@/src/utils/currency.utils";
import { formatDateTime } from "@/src/utils/date.utils";
import { colors, spacing } from "@/src/theme/theme";

export default function OrderDetailsScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { user } = useAuth();
  const { receiptName } = useBranches();
  const [result, setResult] = useState<{ key: string; order: Order | null; error: string | null } | null>(null);
  const key = user && orderId ? `${user.uid}/${orderId}` : null;
  useEffect(() => {
    if (!key || !orderId) return;
    let active = true;
    getCustomerOrder(orderId).then(order => {
      if (active) setResult({ key, order, error: null });
    }).catch(error => {
      if (active) setResult({ key, order: null, error: serviceProblem(error)?.message ?? "Unable to load this order. Please reopen it from history." });
    });
    return () => { active = false; };
  }, [key, orderId]);
  const current = result?.key === key ? result : null;
  const order = current?.order;
  const error = current?.error;
  if (key && !current) return <LoadingScreen />;

  if (error || !order || order.id !== orderId || order.customerId !== user?.uid) {
    return (
      <Screen>
        <Text style={styles.title}>Order unavailable</Text>
        {error && <Text style={styles.meta}>{error}</Text>}
        <AppButton title="Open order history" onPress={() => router.replace("/(tabs)/orders")} />
      </Screen>
    );
  }

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Text style={styles.brand}>FLORE D’AMORE</Text>
      <Text style={styles.meta}>Branch: {receiptName(order.businessId)}</Text>
      <View style={styles.receiptHeader}>
        <Text style={styles.title}>Order #{order.orderNumber}</Text>
        <Text style={styles.paid}>Paid</Text>
      </View>
      <Text style={styles.meta}>{formatDateTime(order.createdAt)}</Text>
      <View style={styles.totalCard}>
        <Ionicons name="checkmark-circle-outline" size={36} color={colors.background} />
        <Text style={{ color: colors.inkMuted }}>A moment well spent</Text>
        <Text style={{ color: colors.inkMuted }}>Total paid</Text>
        <Text style={styles.total}>{formatCurrency(order.totalAmount)}</Text>
        {order.discountAmount > 0 && <Text style={styles.saved}>You saved {formatCurrency(order.discountAmount)} with Flore D’Amore ✨</Text>}
      </View>
      <Text style={styles.sectionTitle}>YOUR ORDER</Text>

      <View style={styles.card}>
        {order.items.map((item, index) => (
          <View key={`${item.name}-${index}`} style={styles.line}>
            <Text style={styles.itemName}>
              {item.quantity} × {item.name}
            </Text>
            <Text style={styles.amount}>
              {formatCurrency(item.totalPrice)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Summary label="Subtotal" value={order.subtotal} />
        <Summary label="Discount" value={-order.discountAmount} />
        <Summary label="Tax" value={order.taxAmount} />
        <Summary label="Total" value={order.totalAmount} bold />
      </View>

      {order.couponId && <View style={styles.card}>
        <Text style={styles.status}>{order.offerLabel || "Coupon applied"}</Text>
        <Text style={styles.meta}>{order.couponCode}</Text>
        <AppButton title="View redeemed coupon" variant="secondary" onPress={() => router.push(`/coupon/${order.couponId}`)} />
      </View>}

    </Screen>
  );
}

function Summary({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: number;
  bold?: boolean;
}) {
  return (
    <View style={styles.line}>
      <Text style={[styles.itemName, bold && styles.bold]}>{label}</Text>
      <Text style={[styles.amount, bold && styles.bold]}>
        {formatCurrency(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg },
  brand: { color: colors.primary, fontSize: 11, fontWeight: "700", letterSpacing: 2.4 },
  receiptHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  paid: { color: colors.success, backgroundColor: colors.surfaceAlt, overflow: "hidden", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, fontSize: 12, fontWeight: "700" },
  totalCard: { backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.border, borderRadius: 18, alignItems: "center", padding: 26, gap: 12 },
  total: { color: colors.background, fontSize: 36, fontWeight: "700" },
  saved: { color: colors.inkMuted, fontSize: 12, textAlign: "center" },
  sectionTitle: { color: colors.muted, fontSize: 11, letterSpacing: 1.6, fontWeight: "700" },
  title: { color: colors.text, fontSize: 28, fontWeight: "700", flex: 1 },
  meta: { color: colors.muted },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.md,
  },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  itemName: { color: colors.text, flex: 1 },
  amount: { color: colors.text },
  bold: { fontWeight: "900", fontSize: 16 },
  status: { color: colors.primary, fontWeight: "900" },
});
