import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/src/firebase/firestore";
import { COLLECTIONS } from "@/src/constants/collections";
import type { LoyaltyAccount } from "./loyalty.types";

export function subscribeToLoyalty(
  customerId: string,
  onValue: (value: LoyaltyAccount | null) => void
) {
  return onSnapshot(
    doc(db, COLLECTIONS.LOYALTY_ACCOUNTS, customerId),
    (snap) => {
      if (!snap.exists()) {
        onValue(null);
        return;
      }

      onValue({
        id: snap.id,
        ...(snap.data() as Omit<LoyaltyAccount, "id">),
      });
    }
  );
}
