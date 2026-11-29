import { hapticSelection } from "@/src/utils/haptics";
import BranchPicker from "@/src/components/BranchPicker";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import DishImage from "@/src/components/DishImage";
import EmptyState from "@/src/components/EmptyState";
import ErrorState from "@/src/components/ErrorState";
import LoadingScreen from "@/src/components/LoadingScreen";
import Screen from "@/src/components/Screen";
import SectionIntro from "@/src/components/SectionIntro";
import { useMenu } from "@/src/features/menu/useMenu";
import { filterMenu, menuTaxLabel } from "@/src/features/menu/menu.utils";
import { formatCurrency } from "@/src/utils/currency.utils";
import { colors } from "@/src/theme/theme";

export default function MenuScreen() {
  const { items, categories, loading, error, retry, branch } = useMenu();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const category = categories.some(item => item.id === selectedCategory) ? selectedCategory : null;
  const filtered = filterMenu(items, categories, category, search);
  return <Screen scroll={false}>
    <FlatList data={loading || error ? [] : filtered} keyExtractor={item => item.id} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      ListHeaderComponent={<>
        <SectionIntro eyebrow="THE CAFÉ MENU" title="Find your favourite." description="A closer look at what’s cooking at your café. Browse here, order with our team when you visit." icon="restaurant-outline" />
        <BranchPicker />
        <Pressable accessibilityRole="button" onPress={retry} style={{ paddingVertical: 12 }}><Text style={{ color: colors.primary }}>Refresh menu</Text></Pressable>
        <Text style={{ color: colors.muted, marginBottom: 12 }}>Menus refresh every 5 minutes. Refresh for the latest availability.</Text>
        <View style={styles.search}><Ionicons name="search-outline" size={20} color={colors.muted} /><TextInput accessibilityLabel="Search menu" placeholder="Coffee, pasta, something sweet…" placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} style={styles.searchInput} returnKeyType="search" />{search.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch("")} style={styles.clear}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable>}</View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {[{ id: null, name: "Everything" }, ...categories].map(item => <Pressable accessibilityRole="tab" accessibilityState={{ selected: category === item.id }} key={item.id ?? "all"} onPress={() => { void hapticSelection(); setSelectedCategory(item.id); }} style={[styles.category, category === item.id && styles.selected]}><Text style={[styles.categoryText, category === item.id && styles.selectedText]}>{item.name}</Text></Pressable>)}
        </ScrollView>
        {!loading && !error && <View style={styles.heading}><Text style={styles.sectionTitle}>{category ? categories.find(item => item.id === category)?.name : "Made with amore"}</Text><Text style={styles.count}>{filtered.length} {filtered.length === 1 ? "dish" : "dishes"}</Text></View>}
      </>}
      ListEmptyComponent={loading ? <View style={styles.loading}><LoadingScreen /></View> : error ? <ErrorState error={error} message="We couldn’t load this café’s menu. Please try again." onRetry={retry} /> : <EmptyState title={search || category ? "Nothing here just yet" : "Something lovely is cooking"} message={search || category ? "Try another category or a different search." : "Our menu will appear here soon. Ask our team what’s available on your next visit."} />}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${formatCurrency(item.price)}${item.popular ? ", popular" : ""}${item.available ? "" : ", currently unavailable"}. View dish`} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]} onPress={() => router.push({ pathname: "/dish/[dishId]", params: { dishId: item.id, branchId: branch?.businessId } })}>
        <View>
          <DishImage uri={item.imageUrl} name={item.name} />
          {!!(item.videoUrl || item.gifUrl) && (
            <View style={styles.videoBadge}>
              <Ionicons name={item.videoUrl ? "play-circle" : "images-outline"} size={17} color={colors.background} />
              <Text style={styles.videoLabel}>{item.videoUrl ? "Watch the dish" : "See animation"}</Text>
            </View>
          )}
        </View>
        <View style={styles.cardContent}>
          <Text style={styles.categoryLabel}>{categories.find(category => category.id === item.categoryId)?.name}</Text>
          {item.popular && <Text style={styles.popular}>🔥 Popular</Text>}
          <Text style={styles.dishName}>{item.name}</Text>
          {!!item.description && <Text numberOfLines={2} style={styles.description}>{item.description}</Text>}
          <View style={styles.footer}><View style={{ flex: 1 }}><Text style={styles.price}>{formatCurrency(item.price)}</Text><Text style={styles.tax}>{menuTaxLabel(item)}</Text></View>{!item.available ? <Text style={styles.unavailable}>Unavailable today</Text> : <Ionicons name="arrow-forward" size={22} color={colors.primary} />}</View>
        </View>
      </Pressable>}
    />
  </Screen>;
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  search: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingLeft: 16, paddingRight: 6 },
  searchInput: { flex: 1, minHeight: 52, color: colors.text, fontSize: 14 },
  clear: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  categories: { gap: 8, paddingVertical: 18 },
  category: { paddingHorizontal: 18, minHeight: 44, justifyContent: "center", borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  selected: { backgroundColor: colors.cream, borderColor: colors.cream },
  categoryText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  selectedText: { color: colors.background },
  heading: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  sectionTitle: { flex: 1, color: colors.text, fontSize: 21, fontWeight: "700" },
  count: { color: colors.muted, fontSize: 12 },
  loading: { height: 200 },
  card: { borderRadius: 24, overflow: "hidden", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  cardContent: { padding: 20 },
  categoryLabel: { color: colors.primary, fontSize: 10, textTransform: "uppercase", letterSpacing: 1.5, fontWeight: "700" },
  popular: { color: colors.cream, fontSize: 12, fontWeight: "700", marginTop: 8 },
  dishName: { color: colors.text, fontSize: 23, fontWeight: "700", marginTop: 8 },
  description: { color: colors.muted, marginTop: 8, lineHeight: 21, fontSize: 14 },
  footer: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 20 },
  price: { color: colors.cream, fontSize: 22, fontWeight: "700" },
  tax: { color: colors.muted, fontSize: 11, marginTop: 4 },
  unavailable: { color: colors.muted, flexShrink: 1, fontSize: 12 },
  videoBadge: { position: "absolute", bottom: 14, right: 14, backgroundColor: colors.cream, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6 },
  videoLabel: { color: colors.background, fontSize: 11, fontWeight: "700" },
});
