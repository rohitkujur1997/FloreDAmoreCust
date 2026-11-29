import { Timestamp } from "firebase/firestore";

export interface AppNotification {
  id: string;
  businessId: string;
  customerId: string;
  title: string;
  body: string;
  type: "offer" | "coupon" | "birthday" | "order" | "system";
  data?: Record<string, string>;
  readAt?: Timestamp;
  createdAt: Timestamp;
}
