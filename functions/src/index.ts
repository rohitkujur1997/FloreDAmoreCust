import { randomBytes } from "crypto";


import {
  FieldValue,
  Timestamp,
  getFirestore,
} from "firebase-admin/firestore";

import { setGlobalOptions } from "firebase-functions";
import {
  HttpsError,
  onCall,
} from "firebase-functions/v2/https";


/*
 * =====================================================
 * FIREBASE ADMIN
 * =====================================================
 */

import "./admin";

const db = getFirestore();


/*
 * =====================================================
 * GLOBAL FUNCTION SETTINGS
 * =====================================================
 */

setGlobalOptions({
  maxInstances: 10,
  region: process.env.FUNCTIONS_REGION || "asia-south1",
});


/*
 * =====================================================
 * CONFIG
 * =====================================================
 *
 * Add CUSTOMER_APP_URL inside functions/.env
 *
 * Example:
 *
 * CUSTOMER_APP_URL=https://your-customer-website.com
 *
 * The same URL format is already used by the Staff App
 * for flyer coupon QR values.
 * =====================================================
 */

function getCustomerAppUrl(): string {
  const value =
    process.env.CUSTOMER_APP_URL;

  if (!value) {
    throw new HttpsError(
      "internal",
      "Customer application URL is not configured."
    );
  }

  return value.replace(/\/+$/, "");
}


/*
 * =====================================================
 * COUPON IDENTITY
 * =====================================================
 */

function generateCouponToken(): string {
  return randomBytes(24)
    .toString("base64url");
}


function generateDisplayCode(): string {
  const first =
    randomBytes(2)
      .toString("hex")
      .toUpperCase();

  const second =
    randomBytes(2)
      .toString("hex")
      .toUpperCase();

  return `FDA-${first}-${second}`;
}


function buildQrValue(
  couponToken: string
): string {
  return `${getCustomerAppUrl()}/c/${encodeURIComponent(
    couponToken
  )}`;
}


/*
 * =====================================================
 * CLAIM CAMPAIGN OFFER
 * =====================================================
 *
 * Customer:
 *
 * Public Campaign
 *       ↓
 * Claim Offer
 *       ↓
 * This callable function
 *       ↓
 * Creates /coupons/{couponToken}
 *       ↓
 * customerId = logged-in Firebase UID
 * source = "campaign"
 * batchId = null
 *
 * One customer can claim a campaign only once.
 * =====================================================
 */

export const claimCampaignOffer =
  onCall(
    async (request) => {
      /*
       * =================================================
       * AUTHENTICATION
       * =================================================
       */

      if (!request.auth) {
        throw new HttpsError(
          "unauthenticated",
          "You must sign in before claiming an offer."
        );
      }


      const customerId =
        request.auth.uid;


      /*
       * =================================================
       * INPUT
       * =================================================
       */

      const businessId =
        request.data?.businessId;

      const campaignId =
        request.data?.campaignId;


      if (
        typeof businessId !== "string" ||
        businessId.trim().length === 0 ||
        businessId.includes("/") || businessId.length > 128
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Business ID is required."
        );
      }


      if (
        typeof campaignId !== "string" ||
        campaignId.trim().length === 0 ||
        campaignId.includes("/") || campaignId.length > 128
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Campaign ID is required."
        );
      }


      /*
       * =================================================
       * REFERENCES
       * =================================================
       */

      const customerReference =
        db.doc(
          `customers/${customerId}`
        );


      const campaignReference =
        db.doc(
          `businesses/${businessId}/campaigns/${campaignId}`
        );


      /*
       * Using customer UID as the claim document ID
       * guarantees one claim per customer/campaign.
       */

      const claimReference =
        db.doc(
          `businesses/${businessId}/campaigns/${campaignId}/claims/${customerId}`
        );


      /*
       * Generate the coupon identity before transaction.
       *
       * If this is already claimed, this generated token
       * is simply discarded.
       */

      const couponToken =
        generateCouponToken();

      const couponReference =
        db.doc(
          `coupons/${couponToken}`
        );


      /*
       * =================================================
       * TRANSACTION
       * =================================================
       */

      return db.runTransaction(
        async (transaction) => {
          /*
           * ===============================================
           * READ CUSTOMER
           * ===============================================
           */

          const customerSnapshot =
            await transaction.get(
              customerReference
            );


          if (!customerSnapshot.exists) {
            throw new HttpsError(
              "failed-precondition",
              "Customer profile not found."
            );
          }


          const customer =
            customerSnapshot.data();


          if (
            customer?.status !== "active"
          ) {
            throw new HttpsError(
              "permission-denied",
              "Your customer account is not active."
            );
          }


          if (
            customer?.businessId !==
            businessId
          ) {
            throw new HttpsError(
              "permission-denied",
              "This offer does not belong to your business."
            );
          }


          /*
           * ===============================================
           * READ CAMPAIGN
           * ===============================================
           */

          const campaignSnapshot =
            await transaction.get(
              campaignReference
            );


          if (!campaignSnapshot.exists) {
            throw new HttpsError(
              "not-found",
              "Offer not found."
            );
          }


          const campaign =
            campaignSnapshot.data();


          if (
            campaign?.businessId !==
            businessId
          ) {
            throw new HttpsError(
              "permission-denied",
              "Invalid campaign."
            );
          }


          /*
           * Customer can claim PUBLIC campaigns only.
           */

          if (
            campaign?.audience !==
            "public"
          ) {
            throw new HttpsError(
              "permission-denied",
              "This offer is not publicly claimable."
            );
          }


          /*
           * For now, claiming is supported only while
           * campaign is active.
           */

          if (
            campaign?.status !==
            "active"
          ) {
            throw new HttpsError(
              "failed-precondition",
              "This offer is not currently active."
            );
          }


          /*
           * ===============================================
           * VALIDITY
           * ===============================================
           */

          const validFrom =
            campaign.validFrom;

          const validUntil =
            campaign.validUntil;


          if (
            !(validFrom instanceof Timestamp) ||
            !(validUntil instanceof Timestamp)
          ) {
            throw new HttpsError(
              "failed-precondition",
              "Offer validity is invalid."
            );
          }


          const now =
            Timestamp.now()
              .toMillis();


          if (
            validFrom.toMillis() >
            now
          ) {
            throw new HttpsError(
              "failed-precondition",
              "This offer has not started yet."
            );
          }


          if (
            validUntil.toMillis() <
            now
          ) {
            throw new HttpsError(
              "failed-precondition",
              "This offer has expired."
            );
          }


          /*
           * ===============================================
           * EXISTING CLAIM
           * ===============================================
           */

          const claimSnapshot =
            await transaction.get(
              claimReference
            );


          if (claimSnapshot.exists) {
            const claim =
              claimSnapshot.data();


            const existingToken =
              claim?.couponToken;


            if (
              typeof existingToken !==
              "string" ||
              existingToken.length === 0
            ) {
              throw new HttpsError(
                "internal",
                "Existing offer claim is invalid."
              );
            }


            return {
              couponToken:
                existingToken,

              alreadyClaimed:
                true,
            };
          }


          /*
           * ===============================================
           * CAMPAIGN SNAPSHOT VALIDATION
           * ===============================================
           */

          const offerTitle =
            typeof campaign.offerTitle ===
            "string"
              ? campaign.offerTitle
              : "";


          const offerDescription =
            typeof campaign.offerDescription ===
            "string"
              ? campaign.offerDescription
              : "";


          const minimumOrder =
            typeof campaign.minimumOrder ===
            "number"
              ? campaign.minimumOrder
              : 0;


          const discountValue =
            typeof campaign.discountValue ===
            "number"
              ? campaign.discountValue
              : 0;


          const discountType =
            campaign.discountType;


          if (
            offerTitle.trim().length === 0
          ) {
            throw new HttpsError(
              "failed-precondition",
              "Offer title is invalid."
            );
          }


          if (
            discountType !== "percentage" &&
            discountType !== "flat"
          ) {
            throw new HttpsError(
              "failed-precondition",
              "Offer discount type is invalid."
            );
          }


          if (!Number.isFinite(minimumOrder) || minimumOrder < 0 ||
              !Number.isFinite(discountValue) || discountValue <= 0 ||
              (discountType === "percentage" && discountValue > 100)) {
            throw new HttpsError(
              "failed-precondition",
              "Offer discount or minimum order is invalid."
            );
          }

          /*
           * ===============================================
           * CREATE CUSTOMER COUPON
           * ===============================================
           */

          const displayCode =
            generateDisplayCode();


          transaction.set(
            couponReference,
            {
              /*
               * -------------------------------------------
               * OWNERSHIP
               * -------------------------------------------
               */

              businessId,

              campaignId,

              /*
               * This coupon was NOT created from a
               * staff flyer batch.
               */

              batchId:
                null,

              customerId,

              source:
                "campaign",


              /*
               * -------------------------------------------
               * OFFER SNAPSHOT
               * -------------------------------------------
               */

              offerLabel:
                offerTitle,

              minimumOrderAmount:
                minimumOrder,

              terms:
                offerDescription,

              /*
               * We can populate this later from business
               * configuration. Customer coupon schema
               * expects a string.
               */

              mapsUrl:
                "https://maps.app.goo.gl/Yd2Dcuumfw9URgy78",

              discountType,

              discountValue,


              /*
               * -------------------------------------------
               * REDEMPTION
               * -------------------------------------------
               */

              maximumRedemptions:
                1,

              redemptionCount:
                0,

              status:
                "active",

              redeemedAt:
                null,

              redeemedBy:
                null,


              /*
               * -------------------------------------------
               * VALIDITY
               * -------------------------------------------
               */

              validFrom,

              expiresAt:
                validUntil,


              /*
               * -------------------------------------------
               * IDENTITY / QR
               * -------------------------------------------
               */

              displayCode,

              qrValue:
                buildQrValue(
                  couponToken
                ),


              /*
               * -------------------------------------------
               * AUDIT
               * -------------------------------------------
               */

              createdBy:
                customerId,

              createdAt:
                FieldValue.serverTimestamp(),

              updatedAt:
                FieldValue.serverTimestamp(),
            }
          );


          /*
           * ===============================================
           * CREATE CLAIM LOCK
           * ===============================================
           */

          transaction.set(
            claimReference,
            {
              businessId,

              campaignId,

              customerId,

              couponToken,

              createdAt:
                FieldValue.serverTimestamp(),
            }
          );


          return {
            couponToken,

            alreadyClaimed:
              false,
          };
        }
      );
    }
  );
export {listCustomerCouponOrders, getCustomerCouponOrder} from "./customer-orders";
export {
  notifyCustomerCoupon, notifyCustomerOffer, queueCustomerPush,
  deliverCustomerPush, retryCustomerPush,
} from "./customer-notifications";
