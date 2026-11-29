import {beforeEach, test, after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

// These tests must never use production Firebase or send a real push.
assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^(127\.0\.0\.1|localhost):\d+$/);
process.env.GCLOUD_PROJECT = 'demo-customer-rules';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const {Timestamp} = require('firebase-admin/firestore');
const {database: db} = require('../functions/lib/admin.js');
const {listCustomerCouponOrders, getCustomerCouponOrder} = require('../functions/lib/customer-orders.js');
const {notifyCustomerCoupon, notifyCustomerOffer, queueCustomerPush, processDelivery, mayPush} = require('../functions/lib/customer-notifications.js');
const realFetch = globalThis.fetch;
const time = Timestamp.fromMillis(1800000000000);
const customer = {businessId: 'cafe', status: 'active', pushNotificationsEnabled: true, marketingConsent: true};
const auth = {uid: 'alice'};
const request = data => ({auth, data});

beforeEach(async () => {
  globalThis.fetch = realFetch;
  await realFetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-customer-rules/databases/(default)/documents`, {method: 'DELETE'});
  await db.doc('customers/alice').set(customer);
});
after(async () => { globalThis.fetch = realFetch; await db.terminate(); });

async function seedOrder(token, owner = 'alice', overrides = {}) {
  const batch = db.batch();
  batch.set(db.doc(`coupons/${token}`), {businessId: 'cafe', customerId: owner, status: 'redeemed', redeemedAt: time, displayCode: token, ...overrides});
  batch.set(db.doc(`businesses/cafe/redemptions/${token}`), {businessId: 'cafe', couponToken: token, orderId: `order-${token}`});
  batch.set(db.doc(`businesses/cafe/orders/order-${token}`), {
    businessId: 'cafe', status: 'paid', orderNumber: 42, coupon: {token},
    items: [{name: 'Coffee', quantity: 1, unitPrice: 100, lineTotal: 100, notes: 'staff only'}],
    subtotal: 100, discountTotal: 10, taxTotal: 0, grandTotal: 90, paidAt: time, createdBy: 'private-staff-id',
  });
  await batch.commit();
}

test('history follows staff POS schema, paginates ties without duplicates, and excludes other customers', async () => {
  for (let i = 0; i < 22; i++) await seedOrder(`coupon-${String(i).padStart(2, '0')}`);
  await seedOrder('other-owner', 'bob');
  const first = await listCustomerCouponOrders.run(request({}));
  const second = await listCustomerCouponOrders.run(request({cursor: first.nextCursor}));
  const third = await listCustomerCouponOrders.run(request({cursor: second.nextCursor}));
  assert.equal(first.orders.length, 10);
  assert.equal(second.orders.length, 10);
  assert.equal(third.orders.length, 2);
  assert.equal(third.nextCursor, null);
  assert.equal(new Set([...first.orders, ...second.orders, ...third.orders].map(o => o.id)).size, 22);
  assert.equal(first.orders[0].totalAmount, 90);
  assert.equal(first.orders[0].items[0].totalPrice, 100);
  assert.equal(first.orders[0].createdBy, undefined);
  assert.equal(first.orders[0].items[0].notes, undefined);
});

test('history excludes standalone redemptions, unpaid orders, and incorrect links', async () => {
  await seedOrder('valid');
  await seedOrder('unpaid');
  await db.doc('businesses/cafe/orders/order-unpaid').update({status: 'billing'});
  await seedOrder('wrong-link');
  await db.doc('businesses/cafe/orders/order-wrong-link').update({'coupon.token': 'another-token'});
  await db.doc('coupons/standalone').set({businessId: 'cafe', customerId: 'alice', status: 'redeemed', redeemedAt: time});
  const page = await listCustomerCouponOrders.run(request({}));
  assert.deepEqual(page.orders.map(o => o.id), ['valid']);
  await assert.rejects(getCustomerCouponOrder.run(request({couponId: 'unpaid'})));
});

test('history authorization rejects unauthenticated, suspended, other-owner and malformed cursor requests', async () => {
  await seedOrder('other', 'bob');
  await assert.rejects(listCustomerCouponOrders.run({data: {}}));
  await assert.rejects(getCustomerCouponOrder.run(request({couponId: 'other'})));
  await assert.rejects(listCustomerCouponOrders.run(request({cursor: {id: '../x'}})));
  await db.doc('customers/alice').update({status: 'suspended'});
  await assert.rejects(listCustomerCouponOrders.run(request({})));
});

test('bounded history scan preserves a cursor through standalone redemptions', async () => {
  const batch = db.batch();
  for (let i = 0; i < 55; i++) batch.set(db.doc(`coupons/z${String(i).padStart(2, '0')}`), {businessId: 'cafe', customerId: 'alice', status: 'redeemed', redeemedAt: time});
  await batch.commit();
  await seedOrder('a-real-order');
  const first = await listCustomerCouponOrders.run(request({}));
  assert.equal(first.orders.length, 0);
  assert.ok(first.nextCursor);
  const second = await listCustomerCouponOrders.run(request({cursor: first.nextCursor}));
  assert.equal(second.orders[0].id, 'a-real-order');
});

test('coupon event retries create one inbox message per assignment/redemption', async () => {
  const coupon = {businessId: 'cafe', customerId: 'alice', status: 'active'};
  const event = {params: {couponId: 'coupon'}, data: {before: {data: () => undefined}, after: {data: () => coupon}}};
  await notifyCustomerCoupon.run(event);
  await notifyCustomerCoupon.run(event);
  assert.equal((await db.collection('notifications').get()).size, 1);
  const redeemed = {...event, data: {before: {data: () => coupon}, after: {data: () => ({...coupon, status: 'redeemed'})}}};
  await notifyCustomerCoupon.run(redeemed);
  await notifyCustomerCoupon.run(redeemed);
  assert.equal((await db.collection('notifications').get()).size, 2);
});

test('only published public campaigns notify active same-business customers once', async () => {
  await db.doc('customers/bob').set({...customer, businessId: 'other'});
  await db.doc('customers/suspended').set({...customer, status: 'suspended'});
  const ref = db.doc('businesses/cafe/campaigns/offer');
  await ref.set({audience: 'public', status: 'scheduled', validUntil: Timestamp.fromMillis(Date.now() + 86400000)});
  const after = await ref.get();
  const event = {params: {businessId: 'cafe', offerId: 'offer'}, data: {before: {data: () => ({status: 'draft'})}, after}};
  await notifyCustomerOffer.run(event);
  await notifyCustomerOffer.run(event);
  assert.equal((await db.collection('notifications').get()).size, 1);
  await notifyCustomerOffer.run({...event, data: {before: after, after}});
  assert.equal((await db.collection('notifications').get()).size, 1);
});

async function seedPush(promotional = false) {
  await db.doc('pushTokens/device').set({businessId: 'cafe', customerId: 'alice', token: 'ExponentPushToken[test]', active: true});
  const note = {businessId: 'cafe', customerId: 'alice', promotional, type: 'coupon', title: 'Coupon redeemed', body: 'Done', data: {couponId: 'coupon'}};
  await db.doc('notifications/note').set(note);
  await queueCustomerPush.run({params: {notificationId: 'note'}, data: {data: () => note}});
  return (await db.collection('pushDeliveries').get()).docs[0];
}

test('push consent distinguishes redemption alerts from promotions', async () => {
  assert.equal(mayPush({...customer, marketingConsent: false}, 'cafe', false), true);
  assert.equal(mayPush({...customer, marketingConsent: false}, 'cafe', true), false);
  assert.equal(mayPush({...customer, pushNotificationsEnabled: false}, 'cafe', false), false);
  await db.doc('customers/alice').update({marketingConsent: false});
  assert.equal(await seedPush(true), undefined);
});

test('delivery deduplicates, checks receipts and deactivates unregistered devices', async () => {
  const job = await seedPush();
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({url, payload: JSON.parse(options.body)});
    return {ok: true, json: async () => ({data: url.endsWith('/send') ? {status: 'ok', id: 'ticket'} : {ticket: {status: 'error', details: {error: 'DeviceNotRegistered'}}}})};
  };
  await Promise.all([processDelivery(job.id), processDelivery(job.id)]);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].payload.data.customerId, 'alice');
  assert.equal((await job.ref.get()).get('status'), 'receipt');
  await job.ref.update({nextAttemptAt: Timestamp.fromMillis(1)});
  await processDelivery(job.id);
  assert.equal((await db.doc('pushTokens/device').get()).get('active'), false);
  assert.equal((await job.ref.get()).get('status'), 'failed');
});

test('queued deliveries recheck preferences and retry transient failures', async () => {
  const job = await seedPush();
  globalThis.fetch = async () => { throw new Error('offline'); };
  await processDelivery(job.id);
  assert.equal((await job.ref.get()).get('attempts'), 1);
  await db.doc('customers/alice').update({pushNotificationsEnabled: false});
  await job.ref.update({nextAttemptAt: Timestamp.fromMillis(1)});
  await processDelivery(job.id);
  assert.equal((await job.ref.get()).get('status'), 'skipped');
});
