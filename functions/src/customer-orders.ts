import {FieldPath, Timestamp, DocumentSnapshot} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {database as db} from "./admin";

type Cursor = {seconds: number; nanoseconds: number; id: string};
const validId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 &&
  value.length <= 128 && !value.includes("/");

async function customerBusiness(uid: string | undefined) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in.");
  const customer = (await db.doc(`customers/${uid}`).get()).data();
  if (customer?.status !== "active" || !validId(customer.businessId)) {
    throw new HttpsError("permission-denied", "Customer account unavailable.");
  }
  return customer.businessId as string;
}

const number = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;
const iso = (value: unknown) =>
  value instanceof Timestamp ? value.toDate().toISOString() : null;

// Return a receipt only after verifying both directions of the staff POS link.
// Staff-only payment IDs, employee IDs and item notes never reach the customer.
async function linkedOrder(coupon: DocumentSnapshot, businessId: string) {
  const data = coupon.data();
  if (!data || data.status !== "redeemed") return null;
  const redemption = (await db.doc(
    `businesses/${businessId}/redemptions/${coupon.id}`
  ).get()).data();
  if (redemption?.businessId !== businessId ||
      redemption.couponToken !== coupon.id || !validId(redemption.orderId)) {
    return null;
  }
  const order = (await db.doc(
    `businesses/${businessId}/orders/${redemption.orderId}`
  ).get()).data();
  if (!order || order.businessId !== businessId ||
      order.coupon?.token !== coupon.id || order.status !== "paid") return null;
  return {
    id: coupon.id,
    businessId,
    customerId: data.customerId,
    orderNumber: String(order.orderNumber ?? ""),
    items: (Array.isArray(order.items) ? order.items : []).map((item) => ({
      name: typeof item.name === "string" ? item.name : "Item",
      quantity: number(item.quantity),
      unitPrice: number(item.unitPrice),
      totalPrice: number(item.lineTotal),
    })),
    subtotal: number(order.subtotal),
    discountAmount: number(order.discountTotal),
    taxAmount: number(order.taxTotal),
    totalAmount: number(order.grandTotal),
    couponId: coupon.id,
    couponCode: typeof data.displayCode === "string" ? data.displayCode : "",
    offerLabel: typeof data.offerLabel === "string" ? data.offerLabel : "",
    status: "completed",
    source: "counter",
    createdAt: iso(order.paidAt) ?? iso(data.redeemedAt),
  };
}

export const listCustomerCouponOrders = onCall({region: process.env.FUNCTIONS_REGION || "asia-south1"}, async (request) => {
  const businessId = await customerBusiness(request.auth?.uid);
  const uid = request.auth!.uid;
  const input = request.data?.cursor as Cursor | undefined;
  if (input && (!validId(input.id) || !Number.isInteger(input.seconds) ||
      input.seconds < 0 || input.seconds > 253402300799 ||
      !Number.isInteger(input.nanoseconds) || input.nanoseconds < 0 ||
      input.nanoseconds >= 1000000000)) {
    throw new HttpsError("invalid-argument", "Invalid history cursor.");
  }
  let query = db.collection("coupons")
    .where("businessId", "==", businessId).where("customerId", "==", uid)
    .where("status", "==", "redeemed")
    .orderBy("redeemedAt", "desc").orderBy(FieldPath.documentId(), "desc");
  if (input) query = query.startAfter(
    new Timestamp(input.seconds, input.nanoseconds), input.id
  );
  // Bound reads even when many standalone scans have no POS order.
  const snapshot = await query.limit(51).get();
  const scanned = snapshot.docs.slice(0, 50);
  const orders = [];
  let last: Cursor | null = null;
  let visited = 0;
  for (const coupon of scanned) {
    visited++;
    const time = coupon.get("redeemedAt");
    if (!(time instanceof Timestamp)) continue;
    last = {seconds: time.seconds, nanoseconds: time.nanoseconds, id: coupon.id};
    const order = await linkedOrder(coupon, businessId);
    if (order) orders.push(order);
    if (orders.length === 10) break;
  }
  return {orders, nextCursor: visited < snapshot.size ? last : null};
});

export const getCustomerCouponOrder = onCall({region: process.env.FUNCTIONS_REGION || "asia-south1"}, async (request) => {
  const businessId = await customerBusiness(request.auth?.uid);
  const couponId = request.data?.couponId;
  if (!validId(couponId)) {
    throw new HttpsError("invalid-argument", "Invalid order link.");
  }
  const coupon = await db.doc(`coupons/${couponId}`).get();
  if (coupon.get("customerId") !== request.auth!.uid ||
      coupon.get("businessId") !== businessId) {
    throw new HttpsError("not-found", "Order unavailable.");
  }
  const order = await linkedOrder(coupon, businessId);
  if (!order) throw new HttpsError("not-found", "Order unavailable.");
  return order;
});
