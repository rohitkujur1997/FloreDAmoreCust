import { collection, getDocsFromServer, onSnapshot, orderBy, query, where, type DocumentData, type QuerySnapshot } from "firebase/firestore";
import { APP_CONFIG } from "@/src/constants/config";
import { db } from "@/src/firebase/firestore";
import type { Campaign } from "./offer.types";

function offersQuery() {
  return query(
    collection(db, "businesses", APP_CONFIG.businessId, "campaigns"),
    where("audience", "==", "public"),
    where("status", "in", ["active", "scheduled"]),
    orderBy("validFrom", "asc"),
  );
}
function mapOffers(snapshot: QuerySnapshot<DocumentData>): Campaign[] {
  return snapshot.docs.map(document => ({ id: document.id, ...document.data() } as Campaign));
}
export function subscribeToOffers(onValue: (offers: Campaign[]) => void, onError?: (error: Error) => void) {
  return onSnapshot(offersQuery(), snapshot => onValue(mapOffers(snapshot)), error => {
    console.error("Offers listener error:", error);
    onError?.(error);
  });
}
export async function refreshOffers(): Promise<Campaign[]> {
  return mapOffers(await getDocsFromServer(offersQuery()));
}
