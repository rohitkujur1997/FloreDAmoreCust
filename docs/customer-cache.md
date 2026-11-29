# Customer read cache

Profile → Clear cache removes the app-managed menu and order-history cache. It preserves Firebase sign-in, notification preferences and selected branch. It does not delete Firebase records, reset the Firebase quota or clear the SDK/image/video caches.

- Branch menus: five-minute cache, scoped by customer UID and branch ID, saved in AsyncStorage. Menu and dish screens share requests. A focused screen checks again every five minutes and when returning from the background; opening a screen checks the TTL. Refresh menu bypasses a fresh cache. Staff edits can take up to five minutes to appear without manual refresh.
- Order-history pages: one-minute, memory-only cache keyed by UID and pagination cursor. Home and History reuse matching requests. Refresh receipts bypasses the cache. Individual receipts, coupons, redemption state, offers, profiles and the branch registry retain their existing Firebase freshness behaviour.
- Account changes clear cached data. Cached menus are not an authorization mechanism; server requests and payments still enforce Firebase rules.
- Clear cache waits for disk operations; fetches started in an older cache generation cannot restore cleared entries. Only the dedicated `flore:read-cache:v1` storage key is removed. Cache persistence is bounded to twelve menu entries and one million JSON characters; memory is bounded to one hundred entries.
- Failed requests are not cached. Expired menus require a fresh server read; fresh cached menus can display without another server request. Cache writes are local storage operations, not Firestore writes.

No staff app, payment schema or Firestore rule changes are needed. This reduces repeated reads, but remaining reads and actual server writes still count toward the project's quota. Firebase documents listener/reconnection billing at https://firebase.google.com/docs/firestore/pricing.

Validation: `node --test tests/read-cache.test.mjs tests/branches.test.mjs tests/menu-utils.test.mjs tests/dish-video.test.mjs`, `npm run typecheck`, `npm run lint`, and Expo web export.

## Reduced writes and service errors

Push registration shares in-flight requests and records successful registrations locally. Unchanged token/device details skip writes for 24 hours; changed tokens register immediately. Signing out removes the marker. Quota failures pause automatic registration attempts for 30 minutes. Notification read acknowledgements use a transaction and do not overwrite an existing read timestamp. These local markers are separate from Clear cache.

Profile, menu, offers, coupons and history errors now distinguish resource exhaustion, connection, access and session failures. A quota error explains that the café service is temporarily limited; it does not blame the password or instruct customers to create a profile. A resource-exhausted response alone does not establish which daily quota was exceeded.

The supplied usage screenshots show about 20,000 writes and 3,500 reads. Cache hits reduce reads; the new write guards reduce unnecessary writes. The historical source of all writes cannot be established from these aggregate screenshots.
