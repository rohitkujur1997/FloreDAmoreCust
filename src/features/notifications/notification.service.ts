import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "@/src/firebase/auth";
import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import {
  setDoc,
  runTransaction,
  deleteDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "@/src/firebase/firestore";
import { COLLECTIONS } from "@/src/constants/collections";
import { APP_CONFIG } from "@/src/constants/config";
import type { AppNotification } from "./notification.types";

export function subscribeToNotifications(
  customerId: string,
  onValue: (items: AppNotification[]) => void,
  onError?: (error: Error) => void
) {
  const q = query(
    collection(db, COLLECTIONS.NOTIFICATIONS),
    where("customerId", "==", customerId),
    where("businessId", "==", APP_CONFIG.businessId),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(q, (snap) => {
    onValue(
      snap.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Omit<AppNotification, "id">),
      }))
    );
  }, onError);
}

export async function markNotificationRead(notificationId: string) {
  await runTransaction(db, async transaction => {
    const ref = doc(db, COLLECTIONS.NOTIFICATIONS, notificationId);
    const snapshot = await transaction.get(ref);
    if (snapshot.exists() && snapshot.data().readAt == null) transaction.update(ref, { readAt: serverTimestamp() });
  });
}

async function registerPushTokenImpl(customerId: string, requestPermission = true) {
  if (!Device.isDevice || Platform.OS === "web") return null;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Offers and rewards", importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const permission = await Notifications.getPermissionsAsync();
  let finalStatus = permission.status;

  if (finalStatus !== "granted" && requestPermission) {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }

  if (finalStatus !== "granted") return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId || projectId === "REPLACE_WITH_EAS_PROJECT_ID") {
    throw new Error("Set extra.eas.projectId in app.json.");
  }

  const token = (
    await Notifications.getExpoPushTokenAsync({
      projectId,
    })
  ).data;

  // A late permission/token response must not register a device to a signed-out account.
  if (auth.currentUser?.uid !== customerId) return null;
  const tokenId = `${customerId}_${encodeURIComponent(token)}`;
  const receiptKey = `push-registration:${customerId}`;
  const signature = JSON.stringify([APP_CONFIG.businessId, token, Device.osName, Device.deviceName]);
  let receipt: { signature?: string; savedAt?: number } | null = null;
  try { receipt = JSON.parse(await AsyncStorage.getItem(receiptKey) ?? "null"); } catch { /* Local storage is optional. */ }
  if (auth.currentUser?.uid !== customerId) return null;
  if (receipt?.signature === signature && typeof receipt.savedAt === "number" && Date.now() >= receipt.savedAt && Date.now() - receipt.savedAt < 86_400_000) return token;
  await setDoc(doc(db, COLLECTIONS.PUSH_TOKENS, tokenId), {
    businessId: APP_CONFIG.businessId,
    customerId,
    token,
    platform: Device.osName ?? "unknown",
    deviceName: Device.deviceName ?? null,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await AsyncStorage.setItem(`push-token:${customerId}`, tokenId);
  await AsyncStorage.setItem(receiptKey, JSON.stringify({ signature, savedAt: Date.now() }));
  return token;
}

const registrationRequests = new Map<string, Promise<string | null>>();
const quotaRetryAfter = new Map<string, number>();
export function registerPushToken(customerId: string, requestPermission = true): Promise<string | null> {
  if ((quotaRetryAfter.get(customerId) ?? 0) > Date.now()) return Promise.resolve(null);
  const existing = registrationRequests.get(customerId);
  if (existing) return requestPermission ? existing.then(token => token ?? registerPushToken(customerId, true)) : existing;
  const request = registerPushTokenImpl(customerId, requestPermission).catch(error => {
    if (error?.code === "resource-exhausted") quotaRetryAfter.set(customerId, Date.now() + 1_800_000);
    throw error;
  }).finally(() => registrationRequests.delete(customerId));
  registrationRequests.set(customerId, request);
  return request;
}

export async function unregisterPushToken(customerId: string) {
  await registrationRequests.get(customerId)?.catch(() => undefined);
  const key = `push-token:${customerId}`;
  const tokenId = await AsyncStorage.getItem(key);
  if (!tokenId) { await AsyncStorage.removeItem(`push-registration:${customerId}`); return; }
  await deleteDoc(doc(db, COLLECTIONS.PUSH_TOKENS, tokenId));
  await AsyncStorage.removeItem(key);
  await AsyncStorage.removeItem(`push-registration:${customerId}`);
}
