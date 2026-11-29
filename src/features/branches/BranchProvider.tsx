import AsyncStorage from "@react-native-async-storage/async-storage";
import { collection, onSnapshot } from "firebase/firestore";
import { createContext, PropsWithChildren, useContext, useEffect, useState } from "react";
import { db } from "@/src/firebase/firestore";
import { useAuth } from "@/src/features/auth/useAuth";
import { useSubscription } from "@/src/hooks/useSubscription";
import { Branch, menuBranches, readBranch, receiptBranchName, selectedMenuBranch, TEST_BRANCH_ID, testingBranch } from "./branch.utils";

const empty: Branch[] = [];
const subscribe = (_key: string, next: (value: Branch[]) => void, fail: (error: Error) => void) =>
  onSnapshot(collection(db, "organizations", "flore-damore", "branches"), snapshot => next(snapshot.docs.flatMap(doc => {
    const branch = readBranch(doc.id, doc.data());
    return branch ? [branch] : [];
  })), fail);
const BranchContext = createContext<ReturnType<typeof useBranchState> | null>(null);
function useBranchState() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [attempt, setAttempt] = useState(0);
  const { value, loading, error } = useSubscription(uid ? `${uid}/${attempt}` : null, empty, subscribe);
  const [selection, setSelection] = useState<{ uid: string; id: string | null } | null>(null);
  useEffect(() => {
    if (!uid) {
      // Clear explicit testing selection on sign-out; it must never be restored automatically.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelection(null);
      return;
    }
    let active = true;
    AsyncStorage.getItem(`menu-branch:${uid}`).catch(() => null).then(id => {
      if (active) setSelection(current => current?.uid === uid ? current : { uid, id: id === TEST_BRANCH_ID ? null : id });
    });
    return () => { active = false; };
  }, [uid]);
  const branches = menuBranches(value);
  const testing = !!uid && selection?.uid === uid && selection.id === TEST_BRANCH_ID;
  const selected = selectedMenuBranch(value, selection?.uid === uid ? selection?.id ?? null : null, testing);
  return {
    branches, menuBranches: testing ? [...branches, testingBranch] : branches, selected, testing,
    enterTesting: () => { if (uid) setSelection({ uid, id: TEST_BRANCH_ID }); },
    leaveTesting: () => { if (uid) setSelection({ uid, id: branches[0]?.businessId ?? null }); },
    loading: loading || (!!uid && selection?.uid !== uid), error,
    retry: () => setAttempt(value => value + 1),
    select: (id: string) => {
      if (!uid || !branches.some(branch => branch.businessId === id)) return;
      setSelection({ uid, id });
      void AsyncStorage.setItem(`menu-branch:${uid}`, id).catch(() => undefined);
    },
    receiptName: (businessId: string) => receiptBranchName(value, businessId),
  };
}
export function BranchProvider({ children }: PropsWithChildren) {
  return <BranchContext.Provider value={useBranchState()}>{children}</BranchContext.Provider>;
}
export function useBranches() {
  const context = useContext(BranchContext);
  if (!context) throw new Error("BranchProvider is missing");
  return context;
}
