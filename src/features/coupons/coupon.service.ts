import {
  collection,
  doc,
  getDoc,
  getDocsFromServer,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
  type DocumentData,
} from "firebase/firestore";

import {
  COLLECTIONS,
} from "@/src/constants/collections";

import {
  APP_CONFIG,
} from "@/src/constants/config";

import {
  db,
} from "@/src/firebase/firestore";

import type {
  Coupon,
  CouponSource,
  CouponStatus,
} from "./coupon.types";


function mapTimestamp(
  value: unknown
): Timestamp | null {

  return value instanceof Timestamp
    ? value
    : null;
}


function mapCouponStatus(
  value: unknown
): CouponStatus {

  if (
    value === "redeemed"
  ) {
    return "redeemed";
  }


  if (
    value === "disabled"
  ) {
    return "disabled";
  }


  /*
   * Legacy support.
   *
   * Old coupons may contain "expired".
   * Expiry is now calculated from expiresAt.
   */
  return value === "active" ? "active" : "disabled";
}


function mapCouponSource(
  value: unknown
): CouponSource | null {

  if (
    value === "flyer" ||
    value === "customer" ||
    value === "campaign" ||
    value === "birthday" ||
    value === "loyalty" ||
    value === "referral" ||
    value === "manual"
  ) {
    return value;
  }


  return null;
}


function mapCouponDocument(
  id: string,
  data: DocumentData
): Coupon {

  return {

    id,


    businessId:
      typeof data.businessId ===
      "string"
        ? data.businessId
        : "",


    campaignId:
      typeof data.campaignId ===
      "string"
        ? data.campaignId
        : null,


    batchId:
      typeof data.batchId ===
      "string"
        ? data.batchId
        : null,


    customerId:
      typeof data.customerId ===
      "string"
        ? data.customerId
        : null,


    source:
      mapCouponSource(
        data.source
      ),


    offerLabel:
      typeof data.offerLabel ===
      "string"
        ? data.offerLabel
        : "Flore D'Amore Offer",


    minimumOrderAmount:
      typeof data.minimumOrderAmount ===
      "number"
        ? data.minimumOrderAmount
        : 0,


    terms:
      typeof data.terms ===
      "string"
        ? data.terms
        : "",


    mapsUrl:
      typeof data.mapsUrl ===
      "string"
        ? data.mapsUrl
        : "",


    discountType:
      data.discountType ===
        "percentage" ||
      data.discountType ===
        "flat"
        ? data.discountType
        : undefined,


    discountValue:
      typeof data.discountValue ===
      "number"
        ? data.discountValue
        : undefined,


    displayCode:
      typeof data.displayCode ===
      "string"
        ? data.displayCode
        : id,


    maximumRedemptions:
      typeof data.maximumRedemptions ===
      "number"
        ? data.maximumRedemptions
        : 1,


    redemptionCount:
      typeof data.redemptionCount ===
      "number"
        ? data.redemptionCount
        : 0,


    status:
      mapCouponStatus(
        data.status
      ),


    redeemedAt:
      mapTimestamp(
        data.redeemedAt
      ),


    redeemedBy:
      typeof data.redeemedBy ===
      "string"
        ? data.redeemedBy
        : null,


    validFrom:
      mapTimestamp(
        data.validFrom
      ),


    expiresAt:
      mapTimestamp(
        data.expiresAt
      ),


    qrValue:
      typeof data.qrValue ===
      "string"
        ? data.qrValue
        : null,


    createdBy:
      typeof data.createdBy ===
      "string"
        ? data.createdBy
        : undefined,


    createdAt:
      mapTimestamp(
        data.createdAt
      ),


    updatedAt:
      mapTimestamp(
        data.updatedAt
      ),
  };
}


/*
 * =====================================================
 * SUBSCRIBE TO CUSTOMER COUPONS
 * =====================================================
 */

function customerCouponsQuery(customerId: string) {
  return query(
    collection(db, COLLECTIONS.COUPONS),
    where("businessId", "==", APP_CONFIG.businessId),
    where("customerId", "==", customerId),
    orderBy("expiresAt", "desc"),
  );
}

export function subscribeToCustomerCoupons(
  customerId: string,

  onValue: (
    coupons: Coupon[]
  ) => void,

  onError?: (
    error: Error
  ) => void
) {

  const couponsQuery = customerCouponsQuery(customerId);

  return onSnapshot(
    couponsQuery,

    (
      snapshot
    ) => {

      const coupons =
        snapshot.docs.map(
          (
            document
          ) =>
            mapCouponDocument(
              document.id,
              document.data()
            )
        );


      onValue(
        coupons
      );
    },

    (
      error
    ) => {

      console.error(
        "Coupon listener error:",
        error
      );


      onError?.(
        error
      );
    }
  );
}


/*
 * =====================================================
 * GET ONE COUPON
 * =====================================================
 */

export async function getCoupon(
  couponId: string
): Promise<Coupon | null> {

  const couponReference =
    doc(
      db,
      COLLECTIONS.COUPONS,
      couponId
    );


  const snapshot =
    await getDoc(
      couponReference
    );


  if (
    !snapshot.exists()
  ) {

    return null;
  }


  return mapCouponDocument(
    snapshot.id,
    snapshot.data()
  );
}
export function subscribeToCoupon(id: string, next: (coupon: Coupon | null) => void, fail: (error: Error) => void) {
  return onSnapshot(doc(db, COLLECTIONS.COUPONS, id), snapshot => {
    next(snapshot.exists() ? mapCouponDocument(snapshot.id, snapshot.data()) : null);
  }, fail);
}

export async function refreshCustomerCoupons(customerId: string): Promise<Coupon[]> {
  const snapshot = await getDocsFromServer(customerCouponsQuery(customerId));
  return snapshot.docs.map(document => mapCouponDocument(document.id, document.data()));
}
