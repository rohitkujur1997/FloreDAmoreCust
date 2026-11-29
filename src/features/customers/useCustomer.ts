import { useState } from "react";
import { useAuth } from "@/src/features/auth/useAuth";
import { useSubscription } from "@/src/hooks/useSubscription";
import type { Customer } from "./customer.types";
import { subscribeToCustomer } from "./customer.service";
const subscribe: typeof subscribeToCustomer = (key, next, fail) => subscribeToCustomer(key.split("/")[0], next, fail);
const empty: Customer | null = null;
export function useCustomer() {
  const [attempt, setAttempt] = useState(0);
  const { user } = useAuth();
  const { value, loading, error } = useSubscription(user ? `${user.uid}/${attempt}` : null, empty, subscribe);
  return { customer: value, loading, error, retry: () => setAttempt(value => value + 1) };
}
