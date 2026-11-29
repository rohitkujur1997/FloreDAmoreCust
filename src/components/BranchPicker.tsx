import { hapticSelection } from "@/src/utils/haptics";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useBranches } from "@/src/features/branches/BranchProvider";
import { colors } from "@/src/theme/theme";
export default function BranchPicker() {
  const { branches, selected, select, loading, error, retry, testing, leaveTesting } = useBranches();
  const [open, setOpen] = useState(false);
  return <>
    {testing && <Pressable accessibilityRole="button" onPress={leaveTesting} style={styles.trigger}><Text style={styles.name}>Testing menu active · Exit testing</Text></Pressable>}
    <Pressable accessibilityRole="button" accessibilityLabel="Switch café branch" onPress={() => error ? retry() : setOpen(true)} style={styles.trigger}>
      <Ionicons name="location-outline" size={24} color={colors.primary} />
      <View style={{ flex: 1 }}><Text style={styles.caption}>YOUR CAFÉ · CHANGE BRANCH</Text><Text style={styles.name}>{loading ? "Finding cafés…" : error ? "Couldn’t load branches · Tap to retry" : selected?.name ?? "No cafés available yet"}</Text></View>
      <Ionicons name="chevron-down" size={20} color={colors.primary} />
    </Pressable>
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
      <View style={styles.overlay}><View style={styles.sheet}>
        <View style={styles.header}><Text style={styles.title}>Choose your café</Text><Pressable accessibilityRole="button" accessibilityLabel="Close branch selection" onPress={() => setOpen(false)} style={{ padding: 12 }}><Ionicons name="close" size={24} color={colors.text} /></Pressable></View>
      
        
        <Text style={styles.hint}>Each café has its own menu. Your offers and coupons stay with you.</Text>
        <ScrollView>{branches.map(branch => <Pressable key={branch.businessId} accessibilityRole="radio" accessibilityState={{ checked: selected?.businessId === branch.businessId }} onPress={() => { void hapticSelection(); select(branch.businessId); setOpen(false); }} style={styles.option}><View style={{ flex: 1 }}><Text style={styles.name}>{branch.name}</Text>{!!branch.address && <Text style={styles.hint}>{branch.address}</Text>}</View><Ionicons name={selected?.businessId === branch.businessId ? "checkmark-circle" : "ellipse-outline"} size={24} color={colors.primary} /></Pressable>)}{!branches.length && <Text style={styles.hint}>Cafés will appear here once they’re available.</Text>}</ScrollView>

    </View></View>
    </Modal>
  </>;
}
const styles = StyleSheet.create({
  trigger: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, marginBottom: 18, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  caption: { color: colors.primary, fontSize: 10, letterSpacing: 1, marginBottom: 6 }, name: { color: colors.text, fontSize: 16, fontWeight: "600" },
  overlay: { flex: 1, backgroundColor: "#0009", justifyContent: "flex-end" }, sheet: { maxHeight: "80%", backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 48 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, title: { color: colors.cream, fontSize: 24, fontWeight: "700" }, hint: { color: colors.muted, lineHeight: 21, marginVertical: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
});
