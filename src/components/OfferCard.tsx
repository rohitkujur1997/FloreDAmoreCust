import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Campaign } from "@/src/features/offers/offer.types";
import { colors } from "@/src/theme/theme";
import { formatDate } from "@/src/utils/date.utils";
import { formatCurrency } from "@/src/utils/currency.utils";

export default function OfferCard({ offer, upcoming = false }: { offer: Campaign; upcoming?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${offer.offerTitle}, ${upcoming ? "upcoming" : "live now"}. View offer`} onPress={() => router.push(`/offer/${offer.id}`)} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <View style={[styles.art, upcoming && styles.upcomingArt]}>
      <View style={styles.top}><Text style={styles.badge}>{upcoming ? "COMING SOON" : "LIVE NOW"}</Text><Ionicons name={upcoming ? "sunny-outline" : "flower-outline"} size={32} color={colors.background} /></View>
      <Text style={styles.discount}>{offer.discountType === "percentage" ? `${offer.discountValue}%` : formatCurrency(offer.discountValue)}<Text style={styles.off}> OFF</Text></Text>
      <Text style={styles.minimum}>{offer.minimumOrder > 0 ? `On orders from ${formatCurrency(offer.minimumOrder)}` : "A little extra joy for your visit"}</Text>
    </View>
    <View style={styles.content}>
      <Text style={styles.title}>{offer.offerTitle}</Text>
      {!!offer.offerDescription && <Text style={styles.body} numberOfLines={3}>{offer.offerDescription}</Text>}
      <View style={styles.footer}><Text style={styles.date}>{upcoming ? `Starts ${formatDate(offer.validFrom)}` : `Until ${formatDate(offer.validUntil)}`}</Text><Ionicons name="arrow-forward" size={20} color={colors.primary} /></View>
    </View>
  </Pressable>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  pressed: { opacity: 0.8 },
  art: { padding: 20, backgroundColor: colors.primary },
  upcomingArt: { backgroundColor: colors.cream },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  badge: { color: colors.background, fontSize: 10, letterSpacing: 1.8, fontWeight: "800" },
  discount: { color: colors.background, fontSize: 38, fontWeight: "800", marginTop: 10 },
  off: { fontSize: 18, fontWeight: "600" },
  minimum: { color: colors.background, fontSize: 13, marginTop: 5 },
  content: { padding: 20 },
  title: { color: colors.text, fontWeight: "700", fontSize: 20 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 8 },
  footer: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
  date: { flex: 1, color: colors.primary, fontSize: 12, fontWeight: "600" },
});
