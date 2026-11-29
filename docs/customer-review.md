# Customer app review

The 2026-10-16 security review supersedes the rules-validation and deployment gaps below. See [security-fixes-2026-10-16.md](security-fixes-2026-10-16.md) and the current `firebase-rules-audit.json` for verified scope. Historical device-release notes below still require device verification.

Local changes preserve businesses/{businessId}/campaigns, top-level coupons, and immutable per-customer campaign claim records used by the staff/customer apps.

## Validation

- App TypeScript and ESLint checks.
- Functions TypeScript build and ESLint checks.
- Expo web production export.
- Ten Firestore rules emulator cases: profile creation/Apple missing email, profile update validation, public offer queries, atomic claims/customer isolation, deleted-voucher recreation, notification ownership, staff redemption validity, suspended accounts/expired campaigns, push-token ownership/upserts, and verified staff invitation acceptance.

Run `npm run test:rules` with Java installed and available on PATH. Tests use demo-customer-rules, not production.

## Release work still needed

- Production uses firestore.shared.rules and firestore.indexes.json via firebase.spark.json; the customer-only firestore.rules remains an audit test fixture. Existing staff offers must satisfy positive discounts, nonnegative minimum order, bounded text, and end-after-start dates on future writes. Staff invitation reads/acceptance now require verified email. Existing customers must have a valid first name and field types on future profile updates.
- Google is enabled in Firebase. Native sign-in uses @react-native-google-signin/google-signin and the real web/iOS clients from Firebase configuration; web uses the Firebase popup flow. EAS signing SHA-1/SHA-256 are registered and GoogleService-Info.plist / google-services.json are configured. New native builds and physical-device verification remain; Play App Signing needs its own certificate registered when publishing. See auth-setup.md.
- Phone login is intentionally hidden to keep Spark free. Old phone routes redirect to login and the broken OTP implementations were removed. The shared Firebase phone provider was not changed.
- EAS project, Android FCM V1 and Apple push credentials are configured. New customer/staff native builds and physical-device delivery verification remain. See customer-orders-and-notifications.md for the Spark staff-device sender and its online-only limitation.
- QR payloads retain the staff-compatible /c/{token} URL format. Confirm the configured external customer website resolves this path; this repository exposes /coupon/{couponId}, not the public flyer website.
- Firestore rules/indexes were deployed and one existing receipt was backfilled. Real customer login, physical-device push delivery and staff-app end-to-end checkout verification were not performed.

The structured remaining rules findings are in firebase-rules-audit.json. Haptics follow https://docs.expo.dev/versions/v57.0.0/sdk/haptics/ and are best-effort so unavailable device feedback cannot interrupt login or offer claims. Rule checks follow https://firebase.google.com/docs/firestore/security/rules-conditions.

Order history now reads owned customerOrders receipts written by staff checkout, replacing the unavailable callable functions. OTA is configured but requires a new native build. See customer-orders-and-notifications.md.
