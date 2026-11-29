const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { initializeApp } = require('firebase/app');
const firestore = require('firebase/firestore');
const projectId = 'demo-bill-customer';
const db = firestore.getFirestore(initializeApp({ projectId, apiKey: 'demo-key' }, 'billing-flow'));
firestore.connectFirestoreEmulator(db, '127.0.0.1', 8189, { mockUserToken: { sub: 'operator', user_id: 'operator' } });
const staffRoot = path.resolve(__dirname, '../../flore-damore-staff');
const root = `http://127.0.0.1:8189/v1/projects/${projectId}/databases/(default)/documents`;
const config = { db, auth: { currentUser: { uid: 'operator' } } };
function load(file) {
  const full = path.resolve(staffRoot, file);
  const output = ts.transpileModule(fs.readFileSync(full, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', output)(name => {
    if (name === '@/src/config/firebase') return config;
    if (name.startsWith('@/')) return load(name.slice(2) + '.ts');
    if (name.startsWith('.')) return load(path.relative(staffRoot, path.resolve(path.dirname(full), name + '.ts')));
    return require(name);
  }, module, module.exports);
  return module.exports;
}
function value(input) {
  if (input === null) return { nullValue: null };
  if (input instanceof Date) return { timestampValue: input.toISOString() };
  if (typeof input === 'boolean') return { booleanValue: input };
  if (typeof input === 'number') return Number.isInteger(input) ? { integerValue: String(input) } : { doubleValue: input };
  if (typeof input === 'string') return { stringValue: input };
  if (Array.isArray(input)) return { arrayValue: { values: input.map(value) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(input).map(([key, item]) => [key, value(item)])) } };
}
async function seed(location, data) {
  const result = await fetch(`${root}/${location}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: value(data).mapValue.fields }) });
  assert.ok(result.ok, await result.text());
}
const base = 'businesses/billing-cafe';
const now = new Date();
const item = { id: 'coffee', menuItemId: 'coffee', name: 'Coffee', unitPrice: 100, quantity: 3, sentQuantity: 1, notes: null, lineTotal: 300 };
const order = { id: 'order', businessId: 'billing-cafe', orderNumber: 1, type: 'dine_in', tableId: 'table', tableName: 'Table 1', status: 'open', items: [item], subtotal: 300, discountTotal: 0, taxTotal: 0, grandTotal: 300, coupon: null, createdBy: 'operator', createdAt: now, updatedAt: now, paidAt: null, paymentId: null, paymentMethod: null };
(async () => {
  const cleared = await fetch(`http://127.0.0.1:8189/emulator/v1/projects/${projectId}/databases/(default)/documents`, { method: 'DELETE' });
  assert.ok(cleared.ok, 'Clear local demo test fixtures');
  await seed(`${base}/members/operator`, { uid: 'operator', businessId: 'billing-cafe', active: true, role: 'staff', name: 'Owner', email: 'owner@example.com', createdAt: now });
  await seed(`${base}/orders/order`, order);
  await seed(`${base}/tables/table`, { id: 'table', businessId: 'billing-cafe', name: 'Table 1', number: 1, capacity: 4, active: true, status: 'occupied', activeOrderId: 'order', createdAt: now, updatedAt: now });
  const billing = load('src/features/billing/billing.service.ts');
  const args = { businessId: 'billing-cafe', orderId: 'order', tableId: 'table', userId: 'operator' };
  await billing.startBilling(args);
  assert.equal((await firestore.getDoc(firestore.doc(db, `${base}/orders/order`))).get('status'), 'billing');
  assert.equal((await firestore.getDoc(firestore.doc(db, `${base}/tables/table`))).get('status'), 'billing');
  await billing.startBilling(args);
  const tickets = await firestore.getDocs(firestore.collection(db, `${base}/kots`));
  assert.equal(tickets.size, 1);
  assert.equal(tickets.docs[0].get('items')[0].quantity, 2);
  assert.equal(tickets.docs[0].get('status'), 'new');
  await billing.completePayment({ businessId: 'billing-cafe', orderId: 'order', userId: 'operator', method: 'cash' });
  // Kitchen continues independently after checkout/payment.
  const kitchen = load('src/features/kitchen/kitchen.service.ts');
  await kitchen.updateKotStatus({ businessId: 'billing-cafe', kotId: tickets.docs[0].id, status: 'preparing' });
  await seed('customers/analytics-customer', { businessId: 'billing-cafe', status: 'active', firstName: 'Current', lastName: 'Name', email: 'current@example.com' });
  await seed(`${base}/orders/history`, { ...order, id: 'history', status: 'paid', tableId: null, customerId: 'analytics-customer', orderNumber: 2, paidAt: now, coupon: { token: 'history-coupon', displayCode: 'SAVE10' } });
  await seed('coupons/history-coupon', { businessId: 'billing-cafe', displayCode: 'SAVE10', offerLabel: 'Coffee offer', status: 'redeemed' });
  await seed(`${base}/redemptions/history-coupon`, { businessId: 'billing-cafe', couponToken: 'history-coupon', orderId: 'history', orderNumber: 2, redeemedAt: now, createdAt: now });
  await seed(`${base}/redemptions/standalone`, { businessId: 'billing-cafe', couponToken: 'standalone', displayCode: 'LEGACY', offerLabel: 'Legacy offer', redeemedAt: now, createdAt: now });
  const redemptions = await load('src/features/redemptions/redemption.service.ts').getRecentRedemptions('billing-cafe');
  const linked = redemptions.find(entry => entry.id === 'history-coupon');
  assert.equal(linked.couponCode, 'SAVE10');
  assert.equal(linked.orderId, 'history');
  assert.equal(linked.customerId, 'analytics-customer');
  assert.equal(redemptions.find(entry => entry.id === 'standalone').orderId, null);
  const analyticsService = load('src/features/customers/customer-analytics.service.ts');
  await assert.rejects(analyticsService.getCustomerAnalytics('billing-cafe', 'analytics-customer'), /Only the owner/);
  await seed(`${base}/members/operator`, { uid: 'operator', businessId: 'billing-cafe', active: true, role: 'owner', name: 'Owner', email: 'owner@example.com', createdAt: now });
  const analytics = await analyticsService.getCustomerAnalytics('billing-cafe', 'analytics-customer');
  assert.equal(analytics.summary.paidBills, 1);
  assert.equal(analytics.summary.totalSpent, 300);
  assert.equal(analytics.customer.firstName, 'Current');

  // Exercise the real payment transaction, not only isolated receipt writes.
  for (const scenario of [
    {id:'linked-only', linked:'alice', couponOwner:undefined},
    {id:'coupon-only', linked:null, couponOwner:'alice'},
    {id:'same-customer', linked:'alice', couponOwner:'alice'},
    {id:'different-customers', linked:'bob', couponOwner:'alice'},
    {id:'anonymous-coupon', linked:'alice', couponOwner:null},
    {id:'no-customer', linked:null, couponOwner:undefined},
  ]) {
    const token = `coupon-${scenario.id}`;
    const hasCoupon = scenario.couponOwner !== undefined;
    const coupon = hasCoupon ? {token, campaignId:'campaign', displayCode:'TEST', offerLabel:'Coffee'} : null;
    await seed(`${base}/orders/${scenario.id}`, {...order, id:scenario.id, type:'takeaway', tableId:null,
      status:'billing', customerId:null, coupon,
      discountTotal:hasCoupon ? 10 : 0, grandTotal:hasCoupon ? 290 : 300});
    for (const uid of ['alice','bob']) await seed(`customers/${uid}`, {businessId:'billing-cafe', status:'active'});
    // Match the staff UI: persist the selected customer before taking payment.
    if (scenario.linked) {
      await load('src/features/customers/customer.service.ts').saveBillCustomer({
        businessId:'billing-cafe', orderId:scenario.id, customerId:scenario.linked, fields:['email'],
      });
    }
    if (hasCoupon) await seed(`coupons/${token}`, {businessId:'billing-cafe', customerId:scenario.couponOwner,
      campaignId:'campaign', displayCode:'TEST', offerLabel:'Coffee', status:'active', redemptionCount:0, maximumRedemptions:1});
    await billing.completePayment({businessId:'billing-cafe', orderId:scenario.id, userId:'operator', method:'cash'});
    for (const uid of ['alice','bob']) {
      const app = initializeApp({projectId, apiKey:'demo-key'}, `${scenario.id}-${uid}`);
      const customerDb = firestore.getFirestore(app);
      firestore.connectFirestoreEmulator(customerDb, '127.0.0.1', 8189, {mockUserToken:{sub:uid,user_id:uid}});
      try {
        const history = await firestore.getDocs(firestore.query(firestore.collection(customerDb,'customerOrders'), firestore.where('customerId','==',uid)));
        const receipts = history.docs.filter(d=>d.get('sourceOrderId') === scenario.id);
        const expected = scenario.linked===uid || scenario.couponOwner===uid;
        assert.equal(receipts.length, expected ? 1 : 0, `${scenario.id}: ${uid} receipt count`);
        if(expected) {
          assert.equal(receipts[0].get('totalAmount'),hasCoupon ? 290 : 300);
          assert.equal(receipts[0].get('couponId'),hasCoupon ? token : undefined);
        }
      } finally { await firestore.terminate(customerDb); }
    }
  }
  console.log('PASS: real checkout creates customer history for all six customer/coupon combinations with no duplicates.');
  console.log('PASS: dine-in Generate Bill sends unsent KOT once, payment and kitchen continue independently, redemption joins and owner analytics work under current rules.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => firestore.terminate(db));
