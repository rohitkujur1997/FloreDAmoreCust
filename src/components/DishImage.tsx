import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/src/theme/theme";

export default function DishImage({ uri, name }: { uri: string | null; name: string }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return <View style={styles.frame}>
    <View style={styles.placeholder}>
      <View style={styles.plate}><View style={styles.innerPlate}><Ionicons name="restaurant-outline" size={34} color={colors.inkMuted} /></View></View>
      <Text style={styles.caption}>{uri && failedUri === uri ? "Photo unavailable" : "Made with amore"}</Text>
    </View>
    {uri && failedUri !== uri && <Image source={{ uri }} accessibilityLabel={name} style={StyleSheet.absoluteFill} contentFit="cover" transition={180} recyclingKey={uri} onError={() => setFailedUri(uri)} />}
  </View>;
}
const styles = StyleSheet.create({
  frame: { aspectRatio: 1.6, width: "100%", backgroundColor: colors.cream },
  placeholder: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: 14 },
  plate: { width: 100, height: 100, backgroundColor: "#FFF7E3", borderRadius: 50, borderWidth: 1, borderColor: "#D8C9A4", alignItems: "center", justifyContent: "center" },
  innerPlate: { width: 76, height: 76, borderRadius: 38, borderWidth: 1, borderColor: "#E5D6B4", alignItems: "center", justifyContent: "center" },
  caption: { fontSize: 10, color: colors.inkMuted, letterSpacing: 1.5, textTransform: "uppercase" },
});
