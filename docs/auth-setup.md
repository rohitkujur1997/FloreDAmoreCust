# Customer authentication and navigation

## Free-plan authentication

Phone sign-in is intentionally unavailable, as requested. The login screen offers Google and Apple (iOS). Old phone/phone-verify links redirect to login, and the invalid OTP calls without app verification were removed. Firebase's shared phone provider was left unchanged for other apps. No billing upgrade or SMS send was performed.

Google and Apple providers were confirmed enabled in flore-damore-offers. Web authorized domains include localhost and the project's firebaseapp.com/web.app domains. Add the actual domain in Firebase before deploying the web app elsewhere.

## Google native configuration

- Google sign-in uses the native package on Android/iOS, then exchanges its ID token for the existing Firebase JS Auth session. Web uses Firebase signInWithPopup separately.
- The IDs come from the downloaded customer Firebase config, not placeholder environment variables.
- iOS GoogleService-Info.plist is configured and Expo introspection confirms the reversed-client-ID URL scheme.
- A default customer EAS Android keystore was created because none existed. SHA-1 42:D4:7A:EF:50:F1:66:0A:8A:9E:1B:28:27:47:7B:17:26:78:58:DF and its SHA-256 were registered in Firebase. Refreshed google-services.json contains an Android OAuth client.
- app.json names @react-native-google-signin/google-signin/app.plugin.js explicitly. Requiring the package root in Node reproduces the extensionless GoogleSignin import error; the plugin entry loads correctly. Application imports still use the package root through Metro.
- Native Firebase Auth now persists the session in AsyncStorage. Cancelled sign-in returns quietly, repeated taps are guarded, and new accounts go to profile completion.

Native Google sign-in does not work in Expo Go or binaries built before the module was added. Build a new development/preview app. Existing OTA alone cannot add this dependency. EAS preview/production builds use the registered default key. Local Android debug builds and Google Play App Signing may use different certificates: register those SHA fingerprints before testing those distributions.

No real Google account was signed in during this task. A physical-device sign-in/restart/sign-out test remains required. Apple device sign-in also remains a release check.

## Navigation and Orders

Detail pages, notifications, profile editing, notification settings, privacy and connection recovery have a persistent top Back control, including loading/error states. Directly opened screens have a fallback destination. Profile completion has Sign out to return to login without bypassing required profile fields. Tab roots use the tab bar for navigation.

Orders and receipt details use the staff app's green/gold visual structure: clear order number, paid badge, date, item summary, coupon saving and total. History retains ten-record Firestore pagination and only actual coupon-linked paid receipts. No fake active-order tabs or global spending totals were added.

## Checks

Customer TypeScript and ESLint pass. Expo prebuild configuration/introspection succeeds and resolves the Google plugin and iOS URL scheme. Android, iOS and web exports passed. Real-device auth/navigation testing remains.

References:
- https://docs.expo.dev/versions/v57.0.0/
- https://react-native-google-signin.github.io/docs/setting-up/expo
- https://firebase.google.com/docs/auth/limits
