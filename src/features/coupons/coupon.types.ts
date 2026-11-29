import type {
  Timestamp,
} from "firebase/firestore";


export type CouponStatus =
  | "active"
  | "redeemed"
  | "disabled";


export type CouponSource =
  | "flyer"
  | "customer"
  | "campaign"
  | "birthday"
  | "loyalty"
  | "referral"
  | "manual";


export interface Coupon {

  /*
   * Firestore document ID / coupon token.
   */
  id: string;


  /*
   * Ownership.
   */
  businessId: string;

  campaignId: string | null;

  batchId: string | null;

  customerId: string | null;

  source: CouponSource | null;


  /*
   * Offer snapshot.
   */
  offerLabel: string;

  minimumOrderAmount: number;

  terms: string;

  mapsUrl: string;

  discountType?:
    | "percentage"
    | "flat";

  discountValue?: number;


  /*
   * Human-readable coupon code.
   */
  displayCode: string;


  /*
   * Redemption.
   */
  maximumRedemptions: number;

  redemptionCount: number;

  status: CouponStatus;

  redeemedAt: Timestamp | null;

  redeemedBy: string | null;


  /*
   * Validity.
   */
  validFrom: Timestamp | null;

  expiresAt: Timestamp | null;


  /*
   * QR payload created by Staff App.
   */
  qrValue: string | null;


  /*
   * Audit.
   */
  createdBy?: string;

  createdAt?: Timestamp | null;

  updatedAt?: Timestamp | null;
}