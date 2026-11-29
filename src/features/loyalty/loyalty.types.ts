import { Timestamp } from "firebase/firestore";

export interface LoyaltyAccount {
  id: string;
  businessId: string;
  customerId: string;
  points: number;
  lifetimePoints: number;
  tier: "member" | "silver" | "gold" | "vip";
  updatedAt?: Timestamp;
}
