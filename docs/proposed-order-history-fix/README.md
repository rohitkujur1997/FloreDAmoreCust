# Proposed linked-customer order history fix

Status: approved by the user and applied on 2026-10-16. Exact diff hunks were applied to staff checkout and staff receipt rules, and the matching customer receipt rules were updated. The original full-file-copy attempt was rejected by automatic review; applying only approved diff hunks succeeded. See ../customer-orders-and-notifications.md for deployment and release status.

## Cause and behavior

Customer history queries customerOrders by authenticated customerId. Staff payment currently creates these receipts only for personal-coupon owners; the order.customerId link is ignored.

The proposed checkout publishes receipts in the existing payment transaction for both coupon owners and linked customers. A Set deduplicates the same customer. Existing coupon receipt IDs remain unchanged. Linked-only receipts use order_{businessId}_{orderId}. Anonymous coupon plus linked customer is supported. When coupon owner and linked customer differ, both get their respective receipt. No internal payment or staff fields are copied.

The rule change verifies the paid source order, linked customer, totals, timestamp, and coupon/redemption relationship where present. It rejects a second linked receipt for the same coupon owner and preserves immutable receipts and owner-only customer reads. Other rules are untouched.

## Reviewable artifacts

- checkout.patch: exact staff billing.service.ts diff.
- rules.patch: exact staff firestore.rules diff.
- billing.service.ts.txt and firestore.rules: complete proposed files (TypeScript uses .txt to avoid being included in customer compilation).
- ../../tests/proposed-order-history.test.mjs: emulator regressions against proposed staff rules.

## Validation

Default database verified STANDARD, FIRESTORE_NATIVE, asia-south1. Proposed staff source typechecked using the staff tsconfig and a compiler host substituting only the proposed billing service: zero diagnostics.

10 emulator tests passed, including existing coupon receipts, forged totals/owners/source orders/internal fields, raw POS isolation, pagination, notification permissions, linked-only receipts, same-customer coupon deduplication, different linked/coupon customers, unpaid/unlinked orders, arbitrary receipt IDs and immutable receipts.

## Application and validation on 2026-10-16

Applied only the approved diff hunks, preserving unrelated source and rules. Deployed rules matched the staff rules byte-for-byte outside the receipt block before deployment. Firebase deployment dry-run compiled successfully. The approved rules were then deployed successfully to flore-damore-offers on 2026-10-16 (ruleset 6d4265a6-6489-4d21-ad0b-952b24bb1455).

Both apps passed typecheck. All 74 existing staff unit tests, 10 receipt/permission emulator tests, and six end-to-end payment scenarios passed. Payment scenarios cover linked-only, personal-coupon-only, same customer plus coupon, different linked/coupon customers, anonymous coupon plus customer, and no customer. All six customer Spark receipt tests also passed. Run npm run test:linked-orders with Java and Firebase CLI available to repeat the checkout integration regressions.

Regression tests now read the actual staff source and rules: ../../tests/linked-order-history.test.mjs and ../../tests/linked-order-checkout.cjs. The proposed files remain as the original approved review artifacts.

The staff app still needs its normal release/install process; no OTA or native build was published. The customer history reader already accepts these receipts.

This fixes newly completed orders. Previously paid linked-only orders require a separate verified receipt backfill; no existing orders or receipts were changed during patch preparation. Physical-device checkout/history validation remains required.
