import { signOut } from "firebase/auth";
import { auth } from "@/src/firebase/auth";
import { hasCustomerProfile } from "./auth.profile";

export async function loginGoogle() {
  const { signInGoogle } = await import("./providers/google.provider");
  const result = await signInGoogle();
  return { user: result.user, requiresProfile: !await hasCustomerProfile(result.user) };
}
export async function loginApple() {
  const { signInApple } = await import("./providers/apple.provider");
  const result = await signInApple();
  return { user: result.user, requiresProfile: !await hasCustomerProfile(result.user) };
}
export async function logout() {
  if (auth.currentUser) {
    const { unregisterPushToken } = await import("../notifications/notification.service");
    await unregisterPushToken(auth.currentUser.uid);
  }
  return signOut(auth);
}
