import { collection, getDocsFromServer, query, where } from "firebase/firestore";
import { db } from "@/src/firebase/firestore";
import { auth } from "@/src/firebase/auth";
import { readCache } from "@/src/cache/read-cache";
import { readMenuCategory, readMenuItem, sortMenu } from "./menu.utils";
import type { MenuCatalogue } from "./menu.types";

export async function fetchMenu(businessId: string, force = false): Promise<MenuCatalogue> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Please sign in to view the menu.");
  return readCache.get(`menu:${uid}:${businessId}`, 300_000, async () => {
    const reference = (name: string) => query(collection(db, "businesses", businessId, name), where("businessId", "==", businessId), where("active", "==", true));
    const [categories, items] = await Promise.all([getDocsFromServer(reference("menuCategories")), getDocsFromServer(reference("menuItems"))]);
    return {
      categories: sortMenu(categories.docs.flatMap(doc => { const value = readMenuCategory(doc.id, doc.data(), businessId); return value ? [value] : []; })),
      items: sortMenu(items.docs.flatMap(doc => { const value = readMenuItem(doc.id, doc.data(), businessId); return value ? [value] : []; })),
    };
  }, force);
}
