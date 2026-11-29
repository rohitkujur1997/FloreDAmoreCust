import NetInfo from "@react-native-community/netinfo";
import { PropsWithChildren, useEffect, useState } from "react";
import { router } from "expo-router";

export default function NetworkProvider({ children }: PropsWithChildren) {
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline =
        state.isConnected === false || state.isInternetReachable === false;

      if (offline && hasInitialized) {
        router.replace("/network-error");
      }

      if (!offline && !hasInitialized) {
        setHasInitialized(true);
      }
    });

    return unsubscribe;
  }, [hasInitialized]);

  return children;
}
