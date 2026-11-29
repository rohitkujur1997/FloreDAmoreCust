# Customer menu and visual refresh

The branch picker on Home and Menu reads `organizations/flore-damore/branches`. It remembers the selected branch per customer on this device. Only active real branches appear; the legacy `flore-damore` branch is testing-only and excluded from selection. No branch records are deleted or disabled.

Menus read `businesses/{selectedBranchId}/menuCategories` and `menuItems`. Switching clears the previous menu while the selected branch loads. Dish links carry their branch ID. Active categories and dishes use a five-minute branch cache with manual refresh; dishes in hidden categories stay hidden. Availability and tax semantics continue to match the staff catalogue.

The selected menu branch does **not** change the customer profile, `EXPO_PUBLIC_BUSINESS_ID`, offers or coupons. These retain their shared scope. History queries only the signed-in customer's receipts across branches. Receipt labels resolve the bill's recorded `businessId`, including archived branches, never the currently selected menu branch. Unknown branch names fall back to the recorded ID. Staff receipt previews include the same branch identity without changing payment writes or stored receipt fields. Old clients and records remain supported; existing clients need an app update to display the new UI.


Menu search matches words across dish names, descriptions, and category names. It ignores accents, letter case, and word order.

## Popular dishes and media

In the staff app’s dish editor, use **Customer menu highlights** to mark a dish **Popular** or add a photo, GIF, or video. Use direct HTTPS URLs that customers can access. Clear a media field to remove its link.

The customer menu and dish page show the Popular badge when staff enables it. The photo is the default image. Customers can select **See animation** or **Watch the dish** on the dish page when the corresponding media is available.

Missing or failed images show a neutral illustration. On older installed builds without ExpoVideo, the dish page stays available and offers an “Open video” browser fallback. On builds with ExpoVideo, videos are loaded only when the customer chooses “Watch the dish”, have playback/fullscreen controls and a retry state, and pause when the page loses focus or the app enters the background.

## Release requirements

1. Customer menu read access is now deployed from the staff repository’s tested `firestore.rules`, together with the manager Team Members fix. Avoid deploying an older rules file over it. Both customer Firebase configurations still reference `firestore.shared.rules`; reconcile unrelated differences before a future customer-side rules deployment.
2. Build a new development/production native app. `expo-video` is a new native dependency; the previous installed binary uses the browser fallback and cannot receive in-app video support through a JavaScript-only update. The app already uses a fingerprint runtime policy.
3. Verify the tabs, centered detail headers, image loading and video playback on a physical device.

The follow-up manager-access fix deployed the tested staff repository’s `firestore.rules` to `flore-damore-offers` and verified that the active rules match that source. No production app update was performed. Keep deployment sources aligned before any future rules deployment; the customer and staff rules files also contain unrelated differences.

## Navigation and design

The five visible tabs are Home, Menu, Offers, Coupons and Profile. Order history remains at its existing route and is reachable from Home and Profile. Tab icon containers have explicit dimensions and the tab bar includes the bottom safe area. Detail headers use equal left/right widths to center their titles.

Home renders every live offer in a horizontal row, with a count and “See all”; upcoming offers have a separate row. Offers, Coupons, Profile, Orders, offer/receipt details, notifications and profile/settings screens share the cream/green/gold treatment.

## Verification

- `npm run typecheck`
- `npm run lint`
- `npx expo export --platform web --output-dir /tmp/flore-customer-web`
- `node --test tests/menu-utils.test.mjs` (Node 24; four tests)
- `firebase emulators:exec --config firebase.spark.json --only firestore --project demo-customer-rules 'node --test --test-concurrency=1 tests/customer-menu.test.mjs tests/spark-orders.test.mjs'` (Java 21+; thirteen tests)

All checks passed. Device visual/playback checks remain manual.

## Branch regression checks

- Customer typecheck, lint, branch utilities, menu utilities, optional-video compatibility and web export.
- Customer rules: thirteen menu/receipt tests; production staff rules: seven menu/privacy/legacy query tests.
- Staff: thirty unit tests, including legacy receipt formatting and branch label wrapping; shared-coupon emulator flow covers cross-branch redemption and rejection of coupon reuse.
- Production rules and the additive customerOrders index were deployed from the staff repository. Existing live indexes were preserved. No profile migration or payment write change is required.

## Explicit customer testing branch

Profile → Developer testing → type `TEST` → Enter testing branch selects the original Flore D’Amore menu for the current session. It is not included in the normal picker and is never automatically restored. Sign-out or restarting clears testing selection. Home/Menu show a testing notice and an Exit testing button. Selecting a real café also exits testing.

This is a deliberate UI opt-in, not developer authentication or a separate Firebase environment. Existing menu rules still apply, and offers/coupons remain shared production data. Do not redeem live rewards to test menu content.
