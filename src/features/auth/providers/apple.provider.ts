import * as AppleAuthentication from "expo-apple-authentication";


import {
  OAuthProvider,
  signInWithCredential,
} from "firebase/auth";


import {
  auth,
} from "@/src/firebase/auth";
import { hapticSuccess } from "@/src/utils/haptics";



export async function signInApple() {


  const result =
    await AppleAuthentication.signInAsync({

      requestedScopes: [

        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,

        AppleAuthentication.AppleAuthenticationScope.EMAIL,

      ],

    });



  if (!result.identityToken) {

    throw new Error(
      "Apple authentication failed. Missing identity token."
    );

  }



  const provider =
    new OAuthProvider(
      "apple.com"
    );



  const credential =
    provider.credential({

      idToken:
        result.identityToken,

    });



  const resultCredential = await signInWithCredential(

    auth,

    credential

  );
  void hapticSuccess();
  return resultCredential;

}