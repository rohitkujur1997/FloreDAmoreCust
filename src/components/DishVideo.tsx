import { Alert, Linking, Platform, StyleSheet, Text, View } from "react-native";
import { requireOptionalNativeModule } from "expo";

import AppButton from "./AppButton";
import { colors } from "@/src/theme/theme";

// Route discovery evaluates imports before rendering. Keep expo-video behind
// this check so older development clients can still open the dish route.
const VideoPlayer: typeof import("./DishVideoPlayer").default | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") !== null
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Static imports crash older native clients during route discovery.
    ? require("./DishVideoPlayer").default
    : null;

type Props = { uri: string; onRetry: () => void };

export default function DishVideo(props: Props) {
  if (VideoPlayer) return <VideoPlayer {...props} />;

  async function openVideo() {
    try {
      await Linking.openURL(props.uri);
    } catch {
      Alert.alert("Unable to open video", "Please try again later.");
    }
  }

  return <View style={styles.fallback}>
    <Text style={styles.message}>Watch this dish in your browser.</Text>
    <AppButton title="Open video" onPress={() => void openVideo()} />
  </View>;
}

const styles = StyleSheet.create({
  fallback: { padding: 24, gap: 20, backgroundColor: colors.surface, borderRadius: 22 },
  message: { color: colors.text, textAlign: "center", lineHeight: 21 },
});
