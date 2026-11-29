import { createElement, useState } from "react";
import { Keyboard, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import AppButton from "./AppButton";
import { colors, spacing } from "@/src/theme/theme";
import { toDateOnlyString } from "@/src/utils/date.utils";

type Props = { value: string; onChange: (value: string) => void; disabled?: boolean };

export default function DateOfBirthField({ value, onChange, disabled = false }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(new Date(2000, 0, 1));
  const parsed = value ? new Date(`${value}T12:00:00`) : null;
  const selected = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
  function showPicker() {
    Keyboard.dismiss();
    setDraft(selected ?? new Date(2000, 0, 1));
    setOpen(true);
  }
  return (
    <View style={styles.field}>
      <Text style={styles.label}>Date of birth <Text style={styles.optional}>(optional)</Text></Text>
      {Platform.OS === "web" ? createElement("input", {
        type: "date", "aria-label": "Date of birth (optional)", value,
        max: toDateOnlyString(new Date()), disabled,
        onChange: (event: { target: { value: string } }) => onChange(event.target.value),
        style: { colorScheme: "dark", minHeight: 50, borderRadius: 14, border: `1px solid ${colors.border}`, background: colors.surface, color: colors.text, padding: "0 16px", fontSize: 16, boxSizing: "border-box", width: "100%" },
      }) : (
        <Pressable accessibilityRole="button" accessibilityLabel={selected ? `Date of birth, ${selected.toLocaleDateString("en-IN")}. Change date` : "Add date of birth"} accessibilityState={{ disabled, expanded: open }} disabled={disabled} onPress={showPicker} style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
          <Ionicons name="calendar-outline" size={20} color={colors.primary} />
          <Text style={[styles.date, !selected && styles.optional]}>{selected ? selected.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "Add your birthday"}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.muted} />
        </Pressable>
      )}
      <Text style={styles.helper}>Add your birthday for a little extra celebration.</Text>
      {!!value && <Pressable accessibilityRole="button" disabled={disabled} onPress={() => onChange("")} style={styles.clear}><Text style={styles.clearText}>Remove birthday</Text></Pressable>}
      {open && Platform.OS === "android" && (
        <DateTimePicker value={draft} mode="date" display="spinner" maximumDate={new Date()} onDismiss={() => setOpen(false)} onValueChange={(_, date) => { setOpen(false); onChange(toDateOnlyString(date)); }} />
      )}
      {Platform.OS === "ios" && <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <Text style={styles.heading}>Your birthday</Text>
            <DateTimePicker value={draft} mode="date" display="spinner" themeVariant="dark" maximumDate={new Date()} onValueChange={(_, date) => setDraft(date)} />
            <AppButton title="Use this date" onPress={() => { onChange(toDateOnlyString(draft)); setOpen(false); }} />
            <AppButton title="Cancel" variant="secondary" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>}
    </View>
  );
}
const styles = StyleSheet.create({
  field: { gap: 7 }, label: { color: colors.text, fontSize: 14, fontWeight: "700" },
  optional: { color: colors.muted, fontWeight: "400" },
  button: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  date: { color: colors.text, flex: 1, fontSize: 15 }, helper: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  clear: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" }, clearText: { color: colors.primary, fontSize: 13 },
  overlay: { flex: 1, justifyContent: "center", padding: spacing.lg, backgroundColor: "rgba(0,0,0,0.65)" },
  dialog: { width: "100%", maxWidth: 440, alignSelf: "center", padding: spacing.lg, gap: spacing.md, borderRadius: 24, backgroundColor: colors.surface },
  heading: { fontSize: 22, fontWeight: "800", color: colors.text },
});
