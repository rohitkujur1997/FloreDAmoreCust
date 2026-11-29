import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import { auth } from "@/src/firebase/auth";
import { hapticSuccess } from "@/src/utils/haptics";
import config from "../../../../google-services.json";

export async function signInGoogle() {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new Error("Google sign-in needs an installed development or release build. It is not available in Expo Go.");
  }
  const { GoogleSignin, isSuccessResponse } = await import("@react-native-google-signin/google-signin");
  const client = config.client.find(item => item.client_info.android_client_info.package_name === "com.floredamore.customer");
  const webClientId = client?.oauth_client.find(item => item.client_type === 3)?.client_id;
  const iosClientId = client?.services.appinvite_service.other_platform_oauth_client.find(item => item.client_type === 2 && item.ios_info?.bundle_id === "com.floredamore.customer")?.client_id;
  if (!webClientId || !iosClientId) throw new Error("Google sign-in configuration is missing. Please update the app.");
  GoogleSignin.configure({ webClientId, iosClientId });
  if (Platform.OS === "android") await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) throw Object.assign(new Error("Sign-in cancelled"), { code: "auth/cancelled" });
  if (!response.data.idToken) throw new Error("Google could not complete sign-in. Please try again.");
  const result = await signInWithCredential(auth, GoogleAuthProvider.credential(response.data.idToken));
  await hapticSuccess();
  return result;
}
