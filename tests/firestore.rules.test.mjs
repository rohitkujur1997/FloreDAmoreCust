import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, getDoc, collection, query, where, getDocs, writeBatch, Timestamp, serverTimestamp } from 'firebase/firestore';
let env;
const businessId = 'cafe';
const campaignPath = 'businesses/cafe/campaigns/offer';
const campaign = {
  businessId, name: 'Coffee', offerTitle: 'Coffee discount', offerDescription: 'One drink',
  audience: 'public', status: 'active', discountType: 'percentage', discountValue: 10,
  minimumOrder: 100, validFrom: Timestamp.fromMillis(Date.now() - 60000),
  validUntil: Timestamp.fromMillis(Date.now() + 3600000), createdBy: 'manager',
};
const customer = {
  businessId, firstName: 'Alex', lastName: null, email: 'alex@example.com', phone: null,
  dateOfBirth: null, authProvider: 'google', status: 'active', marketingConsent: false,
  pushNotificationsEnabled: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
};
const dbFor = uid => env.authenticatedContext(uid, {email: 'alex@example.com', email_verified: true}).firestore();
const coupon = (customerId = 'alice') => ({
  businessId, campaignId: 'offer', customerId, createdBy: customerId, source: 'campaign', batchId: null,
  status: 'active', maximumRedemptions: 1, redemptionCount: 0, redeemedAt: null, redeemedBy: null,
  displayCode: 'FDA-TEST-CODE', qrValue: 'https://example.com/c/token',
  offerLabel: campaign.offerTitle, terms: campaign.offerDescription, minimumOrderAmount: campaign.minimumOrder,
  discountType: campaign.discountType, discountValue: campaign.discountValue,
  validFrom: campaign.validFrom, expiresAt: campaign.validUntil,
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});
function claim(db, token, overrides = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, `coupons/${token}`), {...coupon(), ...overrides});
  batch.set(doc(db, `${campaignPath}/claims/alice`), {
    businessId, campaignId: 'offer', customerId: 'alice', couponToken: token, createdAt: serverTimestamp(),
  });
  return batch.commit();
}
before(async () => {
  env = await initializeTestEnvironment({projectId: 'demo-customer-rules', firestore: {rules: readFileSync('firestore.rules', 'utf8')}});
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, 'businesses/cafe'), {name: 'Cafe'});
    await setDoc(doc(db, 'customers/alice'), customer);
    await setDoc(doc(db, 'customers/bob'), customer);
    await setDoc(doc(db, campaignPath), campaign);
    await setDoc(doc(db, 'businesses/cafe/members/staff'), {businessId, active: true, role: 'staff'});
  });
});
test('profile creation validates fields and nullable Apple email', async () => {
  await assertSucceeds(setDoc(doc(dbFor('new'), 'customers/new'), customer));
  await assertFails(setDoc(doc(dbFor('evil'), 'customers/evil'), {...customer, role: 'owner'}));
  const apple = env.authenticatedContext('apple', {}).firestore();
  await assertSucceeds(setDoc(doc(apple, 'customers/apple'), {...customer, authProvider: 'apple', email: null}));
});
test('profile update cannot change ownership, status, or field types', async () => {
  const db = dbFor('alice');
  await assertSucceeds(updateDoc(doc(db, 'customers/alice'), {firstName: 'Jamie', updatedAt: serverTimestamp()}));
  for (const changes of [{businessId: 'other'}, {status: 'suspended'}, {firstName: 12}, {marketingConsent: 'yes'}, {role: 'owner'}]) {
    await assertFails(updateDoc(doc(db, 'customers/alice'), {...changes, updatedAt: serverTimestamp()}));
  }
  await assertFails(getDoc(doc(db, 'customers/bob')));
});
test('customer can query public offers but cannot read private campaigns', async () => {
  const db = dbFor('alice');
  await assertSucceeds(getDocs(query(collection(db, 'businesses/cafe/campaigns'), where('audience', '==', 'public'), where('status', 'in', ['active', 'scheduled']))));
  await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), campaignPath), {audience: 'private'}));
  await assertFails(getDoc(doc(db, campaignPath)));
});
test('claim atomically creates one voucher and cannot forge discount or ownership', async () => {
  const db = dbFor('alice');
  await assertFails(claim(db, 'forged', {discountValue: 100}));
  await assertFails(claim(db, 'other', {customerId: 'bob'}));
  await assertSucceeds(claim(db, 'token'));
  await assertFails(claim(db, 'duplicate'));
  await assertSucceeds(getDoc(doc(db, 'coupons/token')));
  await assertFails(getDoc(doc(dbFor('bob'), 'coupons/token')));
  await assertFails(updateDoc(doc(db, 'coupons/token'), {status: 'redeemed'}));
});
test('existing claim cannot recreate a deleted coupon', async () => {
  const db = dbFor('alice');
  await assertSucceeds(claim(db, 'token'));
  await env.withSecurityRulesDisabled(async c => {
    const {deleteDoc} = await import('firebase/firestore');
    await deleteDoc(doc(c.firestore(), 'coupons/token'));
  });
  await assertFails(setDoc(doc(db, 'coupons/token'), coupon()));
});
test('notifications can only be marked read with server time by their owner', async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'notifications/n'), {businessId, customerId: 'alice', readAt: null}));
  await assertSucceeds(updateDoc(doc(dbFor('alice'), 'notifications/n'), {readAt: serverTimestamp()}));
  await assertFails(updateDoc(doc(dbFor('bob'), 'notifications/n'), {readAt: serverTimestamp()}));
  await assertFails(updateDoc(doc(dbFor('alice'), 'notifications/n'), {readAt: 'yesterday'}));
});
test('staff redemption requires valid dates and matching business audit record', async () => {
  await assertSucceeds(claim(dbFor('alice'), 'token'));
  const db = dbFor('staff');
  const redeem = () => {
    const batch = writeBatch(db);
    batch.update(doc(db, 'coupons/token'), {status: 'redeemed', redemptionCount: 1, redeemedBy: 'staff', redeemedAt: serverTimestamp(), updatedAt: serverTimestamp()});
    batch.set(doc(db, 'businesses/cafe/redemptions/token'), {businessId, couponToken: 'token', redeemedBy: 'staff', redeemedAt: serverTimestamp(), createdAt: serverTimestamp()});
    return batch.commit();
  };
  await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), 'coupons/token'), {expiresAt: Timestamp.fromMillis(1)}));
  await assertFails(redeem());
  await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), 'coupons/token'), {expiresAt: campaign.validUntil}));
  await assertSucceeds(redeem());
  await assertFails(redeem());
});
test('expired campaigns and suspended customers cannot claim', async () => {
  await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), campaignPath), {validUntil: Timestamp.fromMillis(1)}));
  await assertFails(claim(dbFor('alice'), 'expired'));
  await env.withSecurityRulesDisabled(async c => {
    await updateDoc(doc(c.firestore(), campaignPath), {validUntil: campaign.validUntil});
    await updateDoc(doc(c.firestore(), 'customers/alice'), {status: 'suspended'});
  });
  await assertFails(claim(dbFor('alice'), 'suspended'));
});
test('push token upserts are owner-only and preserve valid types', async () => {
  const db = dbFor('alice');
  const ref = doc(db, 'pushTokens/alice_token');
  const data = {businessId, customerId: 'alice', token: 'ExponentPushToken[test]', platform: 'iOS', deviceName: null, active: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp()};
  await assertSucceeds(setDoc(ref, data));
  await assertSucceeds(setDoc(ref, data));
  await assertFails(updateDoc(doc(dbFor('bob'), 'pushTokens/alice_token'), {active: false, updatedAt: serverTimestamp()}));
  await assertFails(updateDoc(ref, {token: 123, updatedAt: serverTimestamp()}));
});
test('staff invitations require verified email for acceptance', async () => {
  const path = 'businesses/cafe/invitations/invite';
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), path), {email: 'alex@example.com', status: 'pending'}));
  const unverified = env.authenticatedContext('new', {email: 'alex@example.com', email_verified: false}).firestore();
  await assertFails(updateDoc(doc(unverified, path), {status: 'accepted', acceptedBy: 'new', acceptedAt: serverTimestamp()}));
  await assertSucceeds(updateDoc(doc(dbFor('new'), path), {status: 'accepted', acceptedBy: 'new', acceptedAt: serverTimestamp()}));
});
