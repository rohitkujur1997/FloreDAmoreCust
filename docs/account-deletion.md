# Staff account deletion on Spark

This feature uses Firebase Authentication and Firestore within Spark quotas. It does not use Cloud Functions, Cloud Scheduler, an Admin SDK in the app, or a billing upgrade.

## Employee flow

Settings → Delete account → type DELETE → Pause access and request deletion.

A request at `staffAccountDeletions/{uid}` records the authenticated email, branch, and server timestamp. Firestore rules pause access immediately, including for existing login tokens. The app signs out. Signing in again shows a paused-access screen, with an option to check whether the owner restored access.

This does **not** disable or delete the Firebase Authentication user. App access remains paused after the 30-day recovery window until the owner handles the account manually. No automatic deletion is promised.

## Owner flow

The organization owner (active owner in `businesses/flore-damore/members`) opens Settings → Accounts awaiting deletion → Refresh pending deletions.

- Before 30 days: choose Restore app access. Rules enforce the deadline using the server clock. Branch permissions are preserved.
- If the login was manually disabled: also re-enable it in Firebase Console before the employee can sign in.
- After 30 days: the request shows “manual deletion due”. Open Firebase Authentication, locate the exact UID shown in the request, and manually delete the user. Do not delete an account based only on a similar name.
- Retain the pause record to keep old sessions blocked. The request stays visible until an administrator archives it manually; deleting the Auth user does not automatically update Firestore.

Owner accounts must transfer ownership before requesting deletion. Business orders and records are retained. Authentication deletion does not erase staff profiles or other stored personal data; manage those separately according to the café's retention requirements.

## Deployment

The app has no Cloud Functions deployment configuration. The previous server implementation was removed. The Firestore rules were deployed with approval to `flore-damore-offers` on 2026-09-30 at 14:48 UTC. Firebase confirmed release `bca4676e-150c-443b-aa09-2a8d255d0a8e`. Only Firestore rules were deployed; no billing changes or Cloud Functions were deployed.

```sh
firebase deploy --project flore-damore-offers --only firestore:rules
```

This changes production access rules; review the complete file before deployment. No additional index is required for the pending-request query.

## Verification

Run `npm run typecheck` and `npm test`. With Auth on 9099 and Firestore on 8189, using repository rules and a demo Firebase project, run `node tests/emulator/spark-account-deletion.cjs` via `firebase emulators:exec`.


## Customer app extension (production verified 2026-10-16)

The customer Profile now includes the same request flow. Customer requests use `customerAccountDeletions/{uid}` with the authenticated email/phone (nullable for providers without those values), server request time, and restoration fields. They appear alongside staff requests in the owner's Settings list, labelled Customer or Staff. Only an active organization owner can restore either kind, and rules enforce the same 30-day deadline.

Because these apps share Firebase Authentication identities, either request pauses both apps for that UID. Organization owners cannot request deletion until ownership is transferred. The customer app clears local cached data and removes the current device's push token before submitting, then signs out. Other devices are blocked by rules and the customer app's live access guard. This flow does not guarantee removal of push registrations on other devices or erase retained business records.

The 2026-10-16 production Rules API read-back confirms the customer extension is deployed. The customer `firestore.shared.rules` and staff `firestore.rules` are now synchronized, including the tested customer-profile validation added in that security release. The customer's deployment hook rejects divergent copies. See `security-fixes-2026-10-16.md` and `firebase-rules-audit.json` for deployment evidence.

Regression checks: `node tests/emulator/customer-account-deletion.cjs` loads the customer service from the sibling `flore-damore-customer` repository. The test covers request creation, cleanup/sign-out, recovery, expiry, shared-session denial, and rejected forged/self-restoration operations.
