# Customer history, alerts and OTA — Spark deployment

## No billing upgrade

The active configuration is Firebase Spark. Both firebase.json and firebase.spark.json deploy only Firestore rules/indexes. The un-deployed functions/ implementation is optional legacy work; firebase.functions.optional.json is not required and must not be deployed on the free-plan path.

firestore.shared.rules preserves the live staff POS rules and adds customer-safe receipt and staff notification permissions. firestore.rules is the earlier customer-only audit fixture, not the production deployment file.

## Orders

The verified staff schema is businesses/{businessId}/orders/{orderId}, with order.coupon.token and businesses/{businessId}/redemptions/{couponToken}. The staff checkout now atomically writes customerOrders/{couponToken} for paid personal-coupon orders. These receipts exclude internal notes, payment identifiers and staff IDs. Rules verify the owner, coupon, redemption, paid order and totals. Anonymous flyer coupons and standalone scans without an order are not order history.

As of 2026-10-16, staff checkout also creates a receipt for order.customerId when a customer is tagged without a personal coupon. Customer-plus-coupon orders are deduplicated by customer ID; the personal coupon owner keeps the existing coupon-token receipt ID, and any distinct tagged customer gets order_{businessId}_{orderId}. Linked anonymous-coupon orders retain coupon details. Receipt creation is atomic with payment and verified against the paid order, totals, timestamp, and coupon redemption where present.

As of the 2026-10-16 security fix, `firestore.shared.rules` is synchronized with the authoritative `../flore-damore-staff/firestore.rules`, using a verified production baseline plus customer-profile validation. A predeploy check rejects divergent copies. See `security-fixes-2026-10-16.md`. The 2026-10-16 receipt rule change was deployed from the staff project after verifying there were no unrelated rule differences. Updated staff app code must be released/installed for new receipts to be written. Previously paid linked-only orders were not backfilled.

The customer reads only their own receipts directly from Firestore: ten per page, Previous/Next, refresh and retry. The cursor includes checkout timestamp and document ID to handle tied dates. No callable Function is needed. One existing linked paid order was backfilled; four unlinked/existing candidates were skipped. No original orders were modified.

2026-10-24 verification: the current staff source already writes linked-customer receipts without requiring a coupon. The checkout regression now selects the customer through `saveBillCustomer` before payment instead of pre-seeding the link; all six payment combinations and ten receipt/rules tests passed. Both apps passed typecheck and the customer app passed lint. The customer history screen now labels all account-linked orders correctly, omits the coupon row for undiscounted no-coupon bills, and bypasses the one-minute history cache on screen focus. Staff/customer shared rules still match. These local changes have not been published. An older installed staff build can still omit linked-only receipts; release/install the current staff app, and select the registered customer account before payment. Existing missing receipts are not automatically backfilled.

## Staff-device notification delivery

The sibling staff app has CustomerNotificationDispatch mounted under RoleProvider. While it is open and online, it scans updated personal coupons and creates deterministic inbox messages for assignment/redemption. Owners/managers also scan public active/scheduled campaigns and announce each offer once to active customers. Historical events before integration rollout are ignored. Persistent cursors resume work and a two-minute transaction lease coordinates multiple devices.

Push requires customer pushNotificationsEnabled; promotional offers also require marketingConsent. The sender rechecks account status and offer visibility, uses active tokens, retries up to eight attempts, and disables immediately rejected DeviceNotRegistered tokens. Inbox creation does not require push consent. Staff access is scoped to its business; only managers/owners enumerate customers for offer announcements. No service-account private key is embedded in either app.

This is a free-plan compromise: it is not an always-on server. Alerts wait until the updated staff app is active; offer announcements require an owner/manager session. Expo acceptance is recorded, not confirmed APNs/FCM delivery; this sender does not poll push receipts. A crash after sending but before saving progress can duplicate an alert. Firestore and EAS free-tier quotas still apply.

Both apps need the updated native builds (the staff sender adds expo-crypto). No production test alerts have been sent. End-to-end testing on real devices remains required.

## EAS credentials and OTA

Customer project: https://expo.dev/accounts/rohitkujur/projects/flore-damore-customer

Android FCM V1 credentials were uploaded and assigned to com.floredamore.customer. The existing Apple push key was assigned to the same bundle ID; Apple portal validation and native signing remain build-time checks. The temporary local FCM private key was deleted after upload.

expo-updates is installed, with the project's EAS Update URL, fingerprint runtime compatibility, and development/preview/production channels. Updates check automatically at launch and downloaded changes take effect on a subsequent launch. Existing binaries without this setup cannot acquire OTA support through JavaScript alone.

Build and install a preview APK first:

    eas build --platform android --profile preview

Then publish compatible JS/assets updates:

    npm run update:preview -- --message "Describe the change"
    npm run update:production -- --message "Describe the change"

Native dependency/config changes need a new build; fingerprint runtime prevents incompatible updates reaching old builds. The nine existing EXPO_PUBLIC_* Firebase/business settings were uploaded to the EAS development, preview and production environments. Keep them aligned when changing projects. No native build or OTA release was published in this task.

## Validation and deployment

Spark rules/index deployment succeeded on 2026-09-26. The customerOrders index is ready. Existing staff indexes were retained. Customer typecheck/lint and Android/iOS/web exports, staff typecheck, and all six Spark emulator tests passed. The two new notification scan/queue indexes were still CREATING at the final metadata check; wait for READY before testing dispatch.

    npm run typecheck
    npm run lint
    npm run test:spark
    npm run deploy:spark

The emulator requires Java on PATH (this Mac has /opt/homebrew/opt/openjdk/bin). Tests cover owned receipts, rejected forgeries, raw POS isolation, pagination ties, staff queue permissions, manager announcements and token scope. Also run the staff app typecheck.

Physical-device release check: enable alerts, claim a personal coupon, pay a linked order in the updated staff app, check its receipt and redemption alert, then create a public offer with marketing consent enabled. Test another customer and disabled consent. Google setup and the decision to hide phone login are documented in auth-setup.md.

Expo SDK 57 reference: https://docs.expo.dev/versions/v57.0.0/sdk/updates/
