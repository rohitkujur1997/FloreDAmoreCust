import type {
  Coupon,
} from "./coupon.types";


export type EffectiveCouponStatus =
  | "available"
  | "redeemed"
  | "expired"
  | "disabled"
  | "not_started";


export function getEffectiveCouponStatus(
  coupon: Coupon,
  now = Date.now()
): EffectiveCouponStatus {

  /*
   * Redeemed
   */

  if (
    coupon.status ===
    "redeemed"
    ||
    coupon.redemptionCount >=
      coupon.maximumRedemptions
  ) {

    return "redeemed";
  }


  /*
   * Disabled
   */

  if (
    coupon.status ===
    "disabled"
  ) {

    return "disabled";
  }





  /*
   * Not started yet
   */

  if (
    coupon.validFrom
    &&
    coupon.validFrom
      .toMillis() >
      now
  ) {

    return "not_started";
  }


  /*
   * Expired
   */

  if (
    coupon.expiresAt
    &&
    coupon.expiresAt
      .toMillis() <
      now
  ) {

    return "expired";
  }


  return "available";
}


export function buildCouponQrValue(
  coupon: Coupon
): string | null {

  /*
   * Never invent another QR payload.
   *
   * Staff App generated this value,
   * therefore Customer App displays
   * exactly the same value.
   */

  return coupon.qrValue;
}