import AccountAccessGate from "@/src/features/account/AccountAccessGate";
import { BranchProvider } from "@/src/features/branches/BranchProvider";
import { AuthProvider } from "@/src/features/auth/AuthProvider";
import { PropsWithChildren } from "react";
import NetworkProvider from "./NetworkProvider";

export default function AppProviders({ children }: PropsWithChildren) {
  return (
    <AuthProvider>
      <AccountAccessGate><NetworkProvider><BranchProvider>{children}</BranchProvider></NetworkProvider></AccountAccessGate>
    </AuthProvider>
  );
}
