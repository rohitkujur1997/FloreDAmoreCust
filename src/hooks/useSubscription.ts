import { useEffect, useRef, useState } from "react";

type State<T> = { key: string; value: T; error: Error | null };
export function useSubscription<T>(key: string | null, empty: T,
  subscribe: (key: string, next: (value: T) => void, fail: (error: Error) => void) => () => void, loadFresh?: (key: string) => Promise<T>) {
  const generation = useRef(0);
  const activeKey = useRef<string | null>(null);
  const [state, setState] = useState<State<T> | null>(null);
  useEffect(() => {
    const subscriptionGeneration = ++generation.current;
    activeKey.current = key;
    if (!key) return;
    let active = true;
    const unsubscribe = subscribe(key,
      value => { if (active) setState({ key, value, error: null }); },
      error => { if (active) setState({ key, value: empty, error }); });
    return () => { active = false; activeKey.current = null; generation.current = subscriptionGeneration + 1; unsubscribe(); };
  }, [key, subscribe, empty]);
  const current = key && state?.key === key ? state : null;
  async function refresh() {
    if (!key || !loadFresh || activeKey.current !== key) return;
    const request = generation.current;
    const value = await loadFresh(key);
    // Discard results from an earlier account, subscription or unmounted screen.
    if (generation.current === request) setState({ key, value, error: null });
  }
  return { refresh, value: current?.value ?? empty, loading: !!key && !current, error: current?.error ?? null };
}
