import { useSubscription } from "@/src/hooks/useSubscription";
import { useNow } from "@/src/hooks/useNow";
import {
  useMemo,
} from "react";

import {
  useAuth,
} from "@/src/features/auth/useAuth";

import {
  subscribeToCustomerCoupons,
  refreshCustomerCoupons,
} from "./coupon.service";

import {
  getEffectiveCouponStatus,
} from "./coupon.utils";

import type {
  Coupon,
} from "./coupon.types";


const emptyCoupons: Coupon[] = [];

export function useCoupons() {

  const {
    user,
  } =
    useAuth();


  const { value: coupons, loading, error, refresh } = useSubscription(user?.uid ?? null, emptyCoupons, subscribeToCustomerCoupons, refreshCustomerCoupons);
  const now = useNow();

  const grouped =
    useMemo(
      () => {

        const available:
          Coupon[] = [];

        const upcoming:
          Coupon[] = [];

        const redeemed:
          Coupon[] = [];

        const expired:
          Coupon[] = [];

        const cancelled:
          Coupon[] = [];


        for (
          const coupon
          of coupons
        ) {

          const status =
            getEffectiveCouponStatus(
              coupon, now
            );


          switch (
            status
          ) {

            case "available":

              available.push(
                coupon
              );

              break;


            case "redeemed":

              redeemed.push(
                coupon
              );

              break;


            case "expired":

              expired.push(
                coupon
              );

              break;


            case "disabled":

              cancelled.push(
                coupon
              );

              break;

            case "not_started":
              upcoming.push(
                coupon
              );

              break;
          }
        }


        return {
          available,
          upcoming,
          redeemed,
          expired,
          cancelled,
        };
      },

      [
        coupons, now,
      ]
    );


  return {
    refresh,

    coupons,

    ...grouped,

    loading,

    error,
  };
}