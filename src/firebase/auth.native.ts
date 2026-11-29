import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getAuth, initializeAuth,
  // Firebase exports this from its React Native entry point, but not its web types.
  // @ts-expect-error React Native-only Firebase export.
  getReactNativePersistence,
} from "firebase/auth";
import { app } from "./firebase";

function nativeAuth() {
  try { return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }); }
  catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "auth/already-initialized") return getAuth(app);
    throw error;
  }
}
export const auth = nativeAuth();
