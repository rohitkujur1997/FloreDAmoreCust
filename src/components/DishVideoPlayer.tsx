import { useCallback, useEffect } from "react";
import { ActivityIndicator, AppState, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import AppButton from "./AppButton";
import { colors } from "@/src/theme/theme";

export default function DishVideoPlayer({ uri, onRetry }: { uri: string; onRetry: () => void }) {
  const player = useVideoPlayer(uri, player => { player.loop = false; });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useFocusEffect(useCallback(() => () => player.pause(), [player]));
  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => { if (state !== "active") player.pause(); });
    return () => subscription.remove();
  }, [player]);
  return <View style={styles.container}>
    {status === "error" ? <View style={styles.error}><Text style={styles.message}>This video couldn’t load. Please try again.</Text><AppButton title="Retry video" onPress={onRetry} /></View> : <>
      <VideoView player={player} style={styles.video} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} />
      {(status === "loading" || status === "idle") && <View pointerEvents="none" style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={styles.message}>Loading video…</Text></View>}
    </>}
  </View>;
}
const styles = StyleSheet.create({
  container: { backgroundColor: colors.black, borderRadius: 22, overflow: "hidden", minHeight: 220 },
  video: { width: "100%", aspectRatio: 4 / 3 },
  loading: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: 10 },
  error: { padding: 24, gap: 20 },
  message: { color: colors.text, textAlign: "center", lineHeight: 21 },
});
