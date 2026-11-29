# Security fixes, 16 October 2026

The deployed default Firestore rules were read from the Firebase Rules API before making changes. They exactly matched `../flore-damore-staff/firestore.rules`, but differed substantially from this repository's old `firestore.shared.rules`. Production already restricted personal coupon reads and required verified email with atomic membership creation when accepting staff invitations. The earlier local-only review did not establish that those two issues existed in production.

The customer deployment file now preserves that production baseline, including shared branch access, private coupon delivery, account pauses, payment validation, and linked customer receipts. The only additional database rule changes validate customer profiles on both creation and update: field types and lengths, server timestamps, a create-field allowlist, existing business scope, and nullable Apple email claims. Ownership and immutable identity checks remain enforced. The authoritative staff copy includes the same changes.

`npm run test:rules` now exercises the deployment file rather than the older customer-only fixture. It covers personal coupon isolation, public flyer compatibility, profile validation, verified invitation acceptance, account pauses, menus, notification permissions, and receipt ownership. `npm run test:rules:legacy` retains the old fixture suite for historical comparison. Linked order tests also load the customer deployment file. `npm run test:linked-orders` additionally exercises real staff checkout for six customer/coupon combinations.

The default, Spark, and optional-functions deployment configurations run `scripts/check-shared-rules.cjs` before deployment. This rejects mismatched customer/staff rules and requires the sibling staff checkout. Review and synchronize both copies whenever shared rules change. For this security fix, deploy only `firestore:rules`; index and Functions changes are unnecessary.

Use Node 22.13+ and Java 21+ for the Firebase emulator. On this machine Java 26 is installed at `/opt/homebrew/opt/openjdk@26/libexec/openjdk.jdk/Contents/Home`; the shell's default Java 17 cannot run the current Firebase CLI emulator workflow.

Validation: 28 deployment-rule emulator tests passed; linked checkout passed all six customer/coupon combinations, with 10 linked-order rule tests passing. App TypeScript, ESLint, and 17 selected unit tests are also checked. Production release identifiers and read-back verification are recorded in `firebase-rules-audit.json` after deployment.

Public flyer coupon links intentionally remain bearer links: anyone holding the URL can read their document. Do not place private customer fields or secrets in those documents. Personal coupons require their owner or authorized staff. This focused change does not certify every business/staff schema, dependency, native sign-in flow, or physical-device push delivery.

Production rules were released at 2026-10-16 09:40:06 UTC (15:10:06 IST) as ruleset `7a77ca46-7573-45ff-a1c4-9b3f4a1bdb47`. Rules API read-back exactly matched the tested file (SHA-256 `73ebfaa9e00aa962cf480c6ad3272d85037e568c3e52a07c40a6b9035fd7e4f6`). No index or Functions release was made. Profile form input limits are local changes for the next app release; existing binaries receive the server-side protections immediately.
