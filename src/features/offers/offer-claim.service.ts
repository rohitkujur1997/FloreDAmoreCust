import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

import {
  APP_CONFIG,
} from "@/src/constants/config";

import {
  db,
} from "@/src/firebase/firestore";

import type {
  Campaign,
} from "./offer.types";


export interface ClaimOfferResult {
  couponToken: string;
  alreadyClaimed: boolean;
}


function getCustomerAppUrl(): string {

  const url =
    process.env
      .EXPO_PUBLIC_CUSTOMER_APP_URL;


  if (!url) {
    throw new Error(
      "EXPO_PUBLIC_CUSTOMER_APP_URL is missing."
    );
  }


  return url.replace(
    /\/+$/,
    ""
  );
}


function buildQrValue(
  couponToken: string
): string {

  return `${getCustomerAppUrl()}/c/${encodeURIComponent(
    couponToken
  )}`;
}


function buildDisplayCode(
  couponToken: string
): string {

  const normalized =
    couponToken
      .replace(
        /[^a-zA-Z0-9]/g,
        ""
      )
      .toUpperCase();


  const first =
    normalized
      .slice(0, 4)
      .padEnd(
        4,
        "X"
      );


  const second =
    normalized
      .slice(4, 8)
      .padEnd(
        4,
        "X"
      );


  return `FDA-${first}-${second}`;
}


export async function claimCampaignOffer(
  customerId: string,
  campaign: Campaign
): Promise<ClaimOfferResult> {

  const businessId =
    APP_CONFIG.businessId;


  /*
   * =====================================================
   * EXISTING CLAIM
   * =====================================================
   */

  const claimReference =
    doc(
      db,
      "businesses",
      businessId,
      "campaigns",
      campaign.id,
      "claims",
      customerId
    );


  const existingClaim =
    await getDoc(
      claimReference
    );



  if (
    existingClaim.exists()
  ) {

    const couponToken =
      existingClaim.data()
        .couponToken;


    if (
      typeof couponToken !==
      "string"
    ) {
      throw new Error(
        "Existing offer claim is invalid."
      );
    }


    return {
      couponToken,
      alreadyClaimed:
        true,
    };
  }


  /*
   * =====================================================
   * CREATE RANDOM COUPON DOCUMENT ID
   * =====================================================
   *
   * Firestore generates a random document ID for us.
   * We use that ID as the coupon token.
   * =====================================================
   */

  const couponReference =
    doc(
      collection(
        db,
        "coupons"
      )
    );


  const couponToken =
    couponReference.id;


  const displayCode =
    buildDisplayCode(
      couponToken
    );


  /*
   * =====================================================
   * ATOMIC CLAIM
   * =====================================================
   */

  const batch =
    writeBatch(
      db
    );


  batch.set(
    couponReference,
    {

      businessId,

      campaignId:
        campaign.id,

      batchId:
        null,

      customerId,

      source:
        "campaign",


      /*
       * Campaign snapshot
       */

      offerLabel:
        campaign.offerTitle,

      minimumOrderAmount:
        campaign.minimumOrder,

      terms:
        campaign.offerDescription,

      mapsUrl:
        "https://maps.app.goo.gl/Yd2Dcuumfw9URgy78",

      discountType:
        campaign.discountType,

      discountValue:
        campaign.discountValue,


      /*
       * Redemption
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
       * Validity
       */

      validFrom:
        campaign.validFrom,

      expiresAt:
        campaign.validUntil,


      /*
       * QR
       */

      displayCode,

      qrValue:
        buildQrValue(
          couponToken
        ),


      /*
       * Audit
       */

      createdBy:
        customerId,

      createdAt:
        serverTimestamp(),

      updatedAt:
        serverTimestamp(),
    }
  );


  batch.set(
    claimReference,
    {

      businessId,

      campaignId:
        campaign.id,

      customerId,

      couponToken,

      createdAt:
        serverTimestamp(),
    }
  );



  try {
    await batch.commit();
  } catch (error) {
    // Another device/tap may have won the atomic claim race.
    const winner = await getDoc(claimReference).catch(() => null);
    const token = winner?.data()?.couponToken;
    if (typeof token === "string" && token.length > 0) {
      return { couponToken: token, alreadyClaimed: true };
    }
    throw error;
  }



  return {
    couponToken,
    alreadyClaimed:
      false,
  };
}