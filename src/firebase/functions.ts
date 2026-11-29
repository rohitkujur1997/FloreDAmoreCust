import { getFunctions } from "firebase/functions";

import { APP_CONFIG } from "@/src/constants/config";
import { firebaseApp } from "@/src/firebase/firebase.config";

export const functions = getFunctions(
  firebaseApp,
  APP_CONFIG.functionsRegion
);