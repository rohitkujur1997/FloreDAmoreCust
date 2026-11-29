import type {
  Timestamp,
} from "firebase/firestore";


export type DiscountType =
  | "percentage"
  | "flat";


export type CampaignAudience =
  | "public"
  | "private";


export type CampaignStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "paused"
  | "ended"
  | "cancelled";


export interface Campaign {

  id: string;

  businessId: string;

  name: string;

  offerTitle: string;

  offerDescription: string;

  audience: CampaignAudience;

  discountType: DiscountType;

  discountValue: number;

  minimumOrder: number;

  validFrom: Timestamp;

  validUntil: Timestamp;

  status: CampaignStatus;

  createdBy: string;

  createdAt: Timestamp | null;

  updatedAt: Timestamp | null;
}