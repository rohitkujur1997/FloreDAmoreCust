import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "@/src/features/auth/useAuth";
import { useBranches } from "@/src/features/branches/BranchProvider";
import { useCacheVersion } from "@/src/cache/read-cache";
import { fetchMenu } from "./menu.service";
import type { MenuCatalogue } from "./menu.types";

const empty: MenuCatalogue = { categories: [], items: [] };
export function useMenu(branchId?: string) {
  const branchState = useBranches();
  const branch = branchId ? branchState.menuBranches.find(item => item.businessId === branchId) : branchState.selected;
  const { user } = useAuth();
  const version = useCacheVersion();
  const forceNext = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; value: MenuCatalogue; error: Error | null } | null>(null);
  const id = branch?.businessId;
  const key = user && id && !branchState.loading ? `${user.uid}/${id}/${version}/${attempt}` : null;
  useFocusEffect(useCallback(() => {
    if (!key || !id) return;
    let active = true;
    const load = (force = false) => fetchMenu(id, force).then(value => { if (active) setState({ key, value, error: null }); }).catch(error => { if (active) setState({ key, value: empty, error }); });
    const force = forceNext.current;
    forceNext.current = false;
    void load(force);
    const timer = setInterval(() => { if (AppState.currentState === "active") void load(); }, 300_000);
    const foreground = AppState.addEventListener("change", status => { if (status === "active") void load(); });
    return () => { active = false; clearInterval(timer); foreground.remove(); };
  }, [key, id]));
  const current = state?.key === key ? state : null;
  return { ...(current?.value ?? empty), branch, loading: branchState.loading || (!!key && !current), error: branchState.error || current?.error, retry: () => { forceNext.current = true; if (branchState.error) branchState.retry(); setAttempt(value => value + 1); } };
}
