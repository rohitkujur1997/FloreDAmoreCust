import { useCacheVersion } from "@/src/cache/read-cache";
import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useAuth } from "@/src/features/auth/useAuth";
import { fetchOrderPage } from "./order.service";
import type { OrderCursor, OrderPage } from "./order.types";

type State = OrderPage & { cacheVersion: number; uid: string; page: number; cursors: (OrderCursor | null)[]; loading: boolean; error: Error | null };
export function useOrders() {
  const cacheVersion = useCacheVersion();
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState<State | null>(null);
  const generation = useRef(0);
  const busy = useRef(false);
  const load = useCallback(async (cursors: (OrderCursor | null)[], page: number, force = false) => {
    if (!uid) return;
    const request = ++generation.current;
    busy.current = true;
    setState(previous => ({ orders: previous?.uid === uid ? previous.orders : [], nextCursor: null, cacheVersion, uid, page, cursors, loading: true, error: null }));
    try {
      const result = await fetchOrderPage(cursors[page - 1], force);
      if (generation.current === request) setState({ ...result, cacheVersion, uid, page, cursors, loading: false, error: null });
    } catch (error) {
      if (generation.current === request) setState({ orders: [], nextCursor: null, cacheVersion, uid, page, cursors, loading: false, error: error instanceof Error ? error : new Error("Unable to load orders") });
    } finally {
      if (generation.current === request) busy.current = false;
    }
  }, [uid, cacheVersion]);
  useFocusEffect(useCallback(() => {
    // Checkout happens on a staff device, so a cached page may predate payment.
    void load([null], 1, true);
    return () => { generation.current++; busy.current = false; };
  }, [load]));
  const current = state?.uid === uid && state?.cacheVersion === cacheVersion ? state : null;
  return {
    orders: current?.orders ?? [], loading: !!uid && (!current || current.loading),
    error: current?.error ?? null, page: current?.page ?? 1,
    hasNext: !!current?.nextCursor, hasPrevious: (current?.page ?? 1) > 1,
    refresh: () => { if (!busy.current) void load([null], 1, true); },
    retry: () => { if (!busy.current && current) void load(current.cursors, current.page, true); },
    next: () => { if (!busy.current && current?.nextCursor) void load([...current.cursors.slice(0, current.page), current.nextCursor], current.page + 1); },
    previous: () => { if (!busy.current && current && current.page > 1) void load(current.cursors, current.page - 1); },
  };
}
