import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import AppButton from "@/src/components/AppButton";
import DishImage from "@/src/components/DishImage";
import DishVideo from "@/src/components/DishVideo";
import EmptyState from "@/src/components/EmptyState";
import ErrorState from "@/src/components/ErrorState";
import LoadingScreen from "@/src/components/LoadingScreen";
import Screen from "@/src/components/Screen";
import { useMenu } from "@/src/features/menu/useMenu";
import { menuTaxLabel } from "@/src/features/menu/menu.utils";
import { formatCurrency } from "@/src/utils/currency.utils";
import { colors } from "@/src/theme/theme";
export default function DishScreen() {
  const { dishId, branchId } = useLocalSearchParams<{ dishId: string; branchId?: string }>();
  const { items, categories, loading, error, retry, branch } = useMenu(branchId);
  const [media, setMedia] = useState<{ dishKey: string; kind: "gif" | "video" } | null>(null);
  const [videoAttempt, setVideoAttempt] = useState(0);
  const item = items.find(item => item.id === dishId && categories.some(category => category.id === item.categoryId));
  if (loading) return <LoadingScreen />;
  if (error) return <Screen><ErrorState error={error} message="We couldn’t load this dish." onRetry={retry} /></Screen>;
  if (!item) return <Screen><EmptyState title="This dish is off the menu" message="Explore the menu to find something else you’ll love." /><AppButton title="Explore menu" onPress={() => router.replace("/(tabs)/menu")} style={{ marginTop: 20 }} /></Screen>;
  const dishKey = `${branch?.businessId}/${item.id}`;
  const playing = media?.dishKey === dishKey ? media.kind : null;
  const showingVideo = playing === "video" && !!item.videoUrl;
  const showingGif = playing === "gif" && !!item.gifUrl;

  function toggleMedia(kind: "gif" | "video") {
    setMedia(playing === kind ? null : { dishKey, kind });
  }

  return <Screen contentContainerStyle={styles.screen}>
    <Text style={{ color: colors.primary }}>{branch?.name}</Text>
    <View style={styles.media}>
      {showingVideo && item.videoUrl ? (
        <DishVideo key={`${dishKey}/${item.videoUrl}/${videoAttempt}`} uri={item.videoUrl} onRetry={() => setVideoAttempt(value => value + 1)} />
      ) : (
        <DishImage uri={showingGif ? item.gifUrl : item.imageUrl} name={showingGif ? `Animation of ${item.name}` : item.name} />
      )}
    </View>
    {!!(item.gifUrl || item.videoUrl) && (
      <View style={styles.mediaControls}>
        {item.gifUrl && (
          <Pressable accessibilityRole="button" accessibilityState={{ selected: showingGif }} onPress={() => toggleMedia("gif")} style={styles.mediaButton}>
            <Ionicons name={showingGif ? "image-outline" : "images-outline"} size={20} color={colors.primary} />
            <Text style={styles.mediaLabel}>{showingGif ? "Back to photo" : "See animation"}</Text>
          </Pressable>
        )}
        {item.videoUrl && (
          <Pressable accessibilityRole="button" accessibilityState={{ selected: showingVideo }} onPress={() => toggleMedia("video")} style={styles.mediaButton}>
            <Ionicons name={showingVideo ? "image-outline" : "play-circle-outline"} size={20} color={colors.primary} />
            <Text style={styles.mediaLabel}>{showingVideo ? "Back to photo" : "Watch the dish"}</Text>
          </Pressable>
        )}
      </View>
    )}
    <View style={styles.details}>
      <Text style={styles.eyebrow}>{categories.find(category => category.id === item.categoryId)?.name}</Text>
      {item.popular && <Text style={styles.popular}>🔥 Popular</Text>}
      <Text style={styles.title}>{item.name}</Text>
      {!!item.description && <Text style={styles.description}>{item.description}</Text>}
      <View style={styles.priceRow}><View style={{ flex: 1 }}><Text style={styles.price}>{formatCurrency(item.price)}</Text><Text style={styles.tax}>{menuTaxLabel(item)}</Text></View><Text style={styles.availability}>{item.available ? "Available at the café" : "Unavailable today"}</Text></View>
    </View>
    <View style={styles.note}><Ionicons name="cafe-outline" size={24} color={colors.primary} /><Text style={styles.noteText}>Found something you love? Order with our team when you visit. Ask us about ingredients and dietary preferences.</Text></View>
    <AppButton title="Explore offers for your visit" variant="secondary" onPress={() => router.push("/(tabs)/offers")} />
  </Screen>;
}
const styles = StyleSheet.create({
  mediaControls: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  popular: { color: colors.inkMuted, fontWeight: "700", fontSize: 13, marginTop: 10 },
  screen: { gap: 16 }, media: { borderRadius: 24, overflow: "hidden" }, mediaButton: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", minHeight: 44, paddingHorizontal: 14, backgroundColor: colors.surface, borderRadius: 22 }, mediaLabel: { color: colors.primary, fontWeight: "600", fontSize: 13 }, details: { backgroundColor: colors.cream, borderRadius: 24, padding: 24 }, eyebrow: { color: colors.inkMuted, fontSize: 10, letterSpacing: 1.8, textTransform: "uppercase", fontWeight: "800" }, title: { color: colors.background, fontSize: 30, fontWeight: "700", marginTop: 12 }, description: { color: colors.inkMuted, fontSize: 15, lineHeight: 23, marginTop: 12 }, priceRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16, borderTopWidth: 1, borderTopColor: "#D8C9A4", marginTop: 24, paddingTop: 20 }, price: { color: colors.background, fontSize: 28, fontWeight: "700" }, tax: { color: colors.inkMuted, fontSize: 12, marginTop: 4 }, availability: { color: colors.inkMuted, fontSize: 12, flexShrink: 1 }, note: { flexDirection: "row", gap: 14, padding: 18, backgroundColor: colors.surface, borderRadius: 20 }, noteText: { flex: 1, color: colors.muted, lineHeight: 21, fontSize: 13 }
});
