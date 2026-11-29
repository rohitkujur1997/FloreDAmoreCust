import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "@/src/firebase/auth";
import { hapticSuccess } from "@/src/utils/haptics";

// Web uses Firebase's authorized-domain popup flow. Native has its own module.
export async function signInGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  await hapticSuccess();
  return result;
}
