import { useAuth } from "@/src/features/auth/useAuth";
import { useSubscription } from "@/src/hooks/useSubscription";
import { useNow } from "@/src/hooks/useNow";
import {
  useMemo,
} from "react";

import type {
  Campaign,
} from "./offer.types";

import {
  subscribeToOffers,
  refreshOffers,
} from "./offer.service";


const emptyOffers: Campaign[] = [];
const subscribe = (_key: string, next: (offers: Campaign[]) => void, fail: (error: Error) => void) => subscribeToOffers(next, fail);
export function useOffers() {

  const { user } = useAuth();
  const { value: offers, loading, error, refresh } = useSubscription(user?.uid ?? null, emptyOffers, subscribe, refreshOffers);
  const now = useNow();

  const {
    active,
    upcoming,
  } =
    useMemo(
      () => {

        const currentTime =
          now;


        const activeOffers:
          Campaign[] = [];


        const upcomingOffers:
          Campaign[] = [];


        for (
          const offer
          of offers
        ) {

          const start =
            offer.validFrom
              ?.toDate?.()
              ?.getTime?.();


          const end =
            offer.validUntil
              ?.toDate?.()
              ?.getTime?.();


          if (
            start == null || end == null || end < currentTime
          ) {
            continue;
          }


          if (
            offer.status
              === "active"
            &&
            start
              <= currentTime
            &&
            end
              >= currentTime
          ) {

            activeOffers.push(
              offer
            );

            continue;
          }


          if (
            offer.status
              === "scheduled"
            ||
            start
              > currentTime
          ) {

            upcomingOffers.push(
              offer
            );
          }
        }


        return {
          active:
            activeOffers,

          upcoming:
            upcomingOffers,
        };

      },

      [
        offers, now,
      ]
    );


  return {
    refresh,
    offers,
    active,
    upcoming,
    loading,
    error,
  };
}