import {createHash} from "crypto";
import {DocumentData, FieldPath, FieldValue, Timestamp} from "firebase-admin/firestore";
import {onDocumentCreated, onDocumentWritten} from "firebase-functions/v2/firestore";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {database as db} from "./admin";

const region = process.env.FUNCTIONS_REGION || "asia-south1";
const key = (...parts: string[]) => createHash("sha256").update(JSON.stringify(parts)).digest("hex");
const id = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && !value.includes("/");

export function visibleOffer(data: DocumentData | undefined, now: number) {
  return !!data && data.audience === "public" &&
    ["active", "scheduled"].includes(data.status) &&
    data.validUntil instanceof Timestamp && data.validUntil.toMillis() > now;
}

export function mayPush(customer: DocumentData | undefined, businessId: string, promotional: boolean) {
  return !!customer && customer.businessId === businessId && customer.status === "active" &&
    customer.pushNotificationsEnabled === true && (!promotional || customer.marketingConsent === true);
}

async function createInbox(notificationId: string, data: DocumentData) {
  const ref = db.doc(`notifications/${notificationId}`);
  await db.runTransaction(async (tx) => {
    if ((await tx.get(ref)).exists) return;
    tx.create(ref, {...data, readAt: null, createdAt: FieldValue.serverTimestamp()});
  });
}

export const notifyCustomerCoupon = onDocumentWritten({
  document: "coupons/{couponId}", region, retry: true,
}, async (event) => {
  const before = event.data?.before.data();
  const coupon = event.data?.after.data();
  if (!coupon || !id(coupon.customerId) || !id(coupon.businessId)) return;
  const customer = (await db.doc(`customers/${coupon.customerId}`).get()).data();
  if (customer?.status !== "active" || customer.businessId !== coupon.businessId) return;
  const redeemed = coupon.status === "redeemed" && before?.status !== "redeemed";
  const assigned = coupon.status === "active" && (!before || before.customerId !== coupon.customerId);
  if (!redeemed && !assigned) return;
  const kind = redeemed ? "redeemed" : "assigned";
  await createInbox(key("coupon", event.params.couponId, coupon.customerId, kind), {
    businessId: coupon.businessId, customerId: coupon.customerId, type: "coupon", promotional: false,
    title: redeemed ? "Coupon redeemed" : "A new coupon for you",
    body: redeemed ? "Your coupon was used at Flore D’Amore. Tap to view it." : "Your new reward is ready. Tap to see the details and validity.",
    data: {couponId: event.params.couponId},
  });
});

export const notifyCustomerOffer = onDocumentWritten({
  document: "businesses/{businessId}/campaigns/{offerId}", region, retry: true,
  timeoutSeconds: 540,
}, async (event) => {
  if (!visibleOffer(event.data?.after.data(), Date.now()) ||
      visibleOffer(event.data?.before.data(), Date.now())) return;
  // Deterministic recipient IDs make retries and scheduled -> active edits safe.
  const offer = (await event.data!.after.ref.get()).data();
  if (!visibleOffer(offer, Date.now())) return;
  let cursor: string | undefined;
  while (true) {
    let query = db.collection("customers").where("businessId", "==", event.params.businessId)
      .orderBy(FieldPath.documentId()).limit(200);
    if (cursor) query = query.startAfter(cursor);
    const page = await query.get();
    for (const customer of page.docs) {
      if (customer.get("status") !== "active") continue;
      await createInbox(key("offer", event.params.businessId, event.params.offerId, customer.id), {
        businessId: event.params.businessId, customerId: customer.id, type: "offer", promotional: true,
        title: "A new offer at Flore D’Amore",
        body: "Discover our latest cafe offer. Tap for details.",
        data: {offerId: event.params.offerId},
      });
    }
    if (page.size < 200) break;
    cursor = page.docs[page.size - 1].id;
  }
});

export const queueCustomerPush = onDocumentCreated({
  document: "notifications/{notificationId}", region, retry: true,
}, async (event) => {
  const notification = event.data?.data();
  if (!notification || !id(notification.customerId) || !id(notification.businessId)) return;
  const customer = (await db.doc(`customers/${notification.customerId}`).get()).data();
  if (!mayPush(customer, notification.businessId, notification.promotional === true)) return;
  const tokens = await db.collection("pushTokens").where("customerId", "==", notification.customerId).get();
  const seen = new Set<string>();
  for (const token of tokens.docs) {
    const data = token.data();
    if (!data.active || data.businessId !== notification.businessId ||
        typeof data.token !== "string" || seen.has(data.token)) continue;
    seen.add(data.token);
    const delivery = db.doc(`pushDeliveries/${key(event.params.notificationId, data.token)}`);
    await db.runTransaction(async (tx) => {
      if ((await tx.get(delivery)).exists) return;
      tx.create(delivery, {
        notificationId: event.params.notificationId, tokenId: token.id,
        status: "pending", attempts: 0, nextAttemptAt: Timestamp.now(),
      });
    });
  }
});

interface ExpoResult { status: string; id?: string; details?: {error?: string}; }
async function expo(endpoint: string, payload: unknown): Promise<unknown> {
  const response = await fetch(`https://exp.host/--/api/v2/push/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.EXPO_ACCESS_TOKEN ? {Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}`} : {}),
    },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Expo push request failed: ${response.status}`);
  const body = await response.json() as {data?: unknown; errors?: unknown};
  if (!body.data || body.errors) throw new Error("Expo push response was invalid");
  return body.data;
}

export async function processDelivery(deliveryId: string) {
  const ref = db.doc(`pushDeliveries/${deliveryId}`);
  const job = await db.runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data();
    if (!data || !data.nextAttemptAt || data.nextAttemptAt.toMillis() > Date.now()) return null;
    tx.update(ref, {nextAttemptAt: Timestamp.fromMillis(Date.now() + 120000)});
    return data;
  });
  if (!job) return;
  const finish = (status: string) => ref.update({status, nextAttemptAt: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp()});
  const retry = async (error: string) => {
    const attempts = (job.attempts || 0) + 1;
    if (attempts >= 8) { await finish("failed"); return; }
    await ref.update({attempts, lastError: error.slice(0, 250), nextAttemptAt: Timestamp.fromMillis(Date.now() + Math.min(3600000, 30000 * 2 ** attempts))});
  };
  try {
    const tokenRef = db.doc(`pushTokens/${job.tokenId}`);
    const token = (await tokenRef.get()).data();
    if (job.status === "receipt") {
      const receipts = await expo("getReceipts", {ids: [job.ticketId]}) as Record<string, ExpoResult>;
      const receipt = receipts[job.ticketId];
      if (!receipt) { await retry("Receipt not ready"); return; }
      if (receipt.details?.error === "DeviceNotRegistered" && token) await tokenRef.update({active: false});
      await finish(receipt.status === "ok" ? "delivered" : "failed");
      return;
    }
    const note = (await db.doc(`notifications/${job.notificationId}`).get()).data();
    if (!note || !token?.active || token.customerId !== note.customerId || token.businessId !== note.businessId) {
      await finish("skipped"); return;
    }
    const customer = (await db.doc(`customers/${note.customerId}`).get()).data();
    if (!mayPush(customer, note.businessId, note.promotional === true)) { await finish("skipped"); return; }
    if (note.type === "offer") {
      const offer = (await db.doc(`businesses/${note.businessId}/campaigns/${note.data.offerId}`).get()).data();
      if (!visibleOffer(offer, Date.now())) { await finish("skipped"); return; }
    }
    const ticket = await expo("send", {
      to: token.token, title: note.title, body: note.body, sound: "default", channelId: "default",
      data: {...note.data, customerId: note.customerId, businessId: note.businessId, notificationId: job.notificationId},
    }) as ExpoResult;
    if (ticket.status === "ok" && ticket.id) {
      await ref.update({status: "receipt", ticketId: ticket.id, attempts: 0, nextAttemptAt: Timestamp.fromMillis(Date.now() + 15 * 60000)});
    } else if (ticket.details?.error === "DeviceNotRegistered") {
      await tokenRef.update({active: false}); await finish("failed");
    } else if (ticket.details?.error === "MessageRateExceeded") {
      await retry("Rate limited");
    } else {
      await finish("failed");
    }
  } catch (error) {
    await retry(error instanceof Error ? error.message : "Push delivery failed");
  }
}

export const deliverCustomerPush = onDocumentCreated({
  document: "pushDeliveries/{deliveryId}", region, retry: true,
}, async (event) => { await processDelivery(event.params.deliveryId); });

export const retryCustomerPush = onSchedule({schedule: "every 1 minutes", region}, async () => {
  const jobs = await db.collection("pushDeliveries").where("nextAttemptAt", "<=", Timestamp.now())
    .orderBy("nextAttemptAt").limit(50).get();
  // Keep requests below Expo's per-project rate limit.
  for (const job of jobs.docs) await processDelivery(job.id);
});
