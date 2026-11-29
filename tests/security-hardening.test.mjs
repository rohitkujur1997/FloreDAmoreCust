import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

let env;
const profile = () => ({
  businessId: 'cafe', firstName: 'Alex', lastName: null, email: 'alex@example.com',
  phone: null, dateOfBirth: null, authProvider: 'google', status: 'active',
  marketingConsent: false, pushNotificationsEnabled: false,
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});
const client = (uid, verified = true) => env.authenticatedContext(uid, {
  email: 'alex@example.com', email_verified: verified,
}).firestore();

before(async () => {
  // Exercise the file used by both default and Spark production deployments.
  for (const config of ['firebase.json', 'firebase.spark.json', 'firebase.linked-orders.json']) {
    const { firestore } = JSON.parse(readFileSync(config, 'utf8'));
    if (firestore.rules !== 'firestore.shared.rules') throw new Error(`${config} uses a different rules file`);
  }
  env = await initializeTestEnvironment({ projectId: 'demo-customer-rules', firestore: {
    rules: readFileSync('firestore.shared.rules', 'utf8'),
  } });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await setDoc(doc(db, 'businesses/cafe'), { name: 'Cafe' });
    for (const uid of ['alice', 'bob']) await setDoc(doc(db, 'customers', uid), profile());
    await setDoc(doc(db, 'businesses/cafe/members/staff'), { businessId: 'cafe', active: true, role: 'staff' });
    await setDoc(doc(db, 'coupons/personal'), { businessId: 'cafe', customerId: 'alice', source: 'campaign', status: 'active' });
    await setDoc(doc(db, 'coupons/flyer'), { businessId: 'cafe', customerId: null, source: 'flyer', status: 'active' });
    await setDoc(doc(db, 'businesses/cafe/invitations/invite'), {
      businessId: 'cafe', email: 'alex@example.com', name: 'Alex', role: 'staff',
      status: 'pending', createdBy: 'owner', createdAt: serverTimestamp(), acceptedBy: null, acceptedAt: null,
    });
  });
});

test('personal coupons are private while public flyer links and staff scanning still work', async () => {
  const anonymous = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anonymous, 'coupons/personal')));
  await assertFails(getDoc(doc(client('bob'), 'coupons/personal')));
  await assertSucceeds(getDoc(doc(client('alice'), 'coupons/personal')));
  await assertSucceeds(getDoc(doc(client('staff'), 'coupons/personal')));
  await assertSucceeds(getDoc(doc(anonymous, 'coupons/flyer')));
  await assertFails(getDocs(collection(anonymous, 'coupons')));
});

test('profile creation rejects arbitrary fields, invalid values, foreign identity and unknown businesses', async () => {
  const db = client('new');
  for (const changes of [
    { role: 'owner' }, { businessId: 'unknown' }, { firstName: 42 }, { firstName: 'A' },
    { firstName: 'A'.repeat(51) }, { lastName: 'A'.repeat(51) }, { phone: '1'.repeat(21) },
    { email: 'someone-else@example.com' }, { dateOfBirth: 'x'.repeat(11) },
    { profileImageUrl: 'x'.repeat(2049) }, { marketingConsent: 'yes' },
    { pushNotificationsEnabled: 1 }, { status: 'suspended' }, { createdAt: 'yesterday' }, { updatedAt: 'today' },
  ]) await assertFails(setDoc(doc(db, 'customers/new'), { ...profile(), ...changes }));
  await assertSucceeds(setDoc(doc(db, 'customers/new'), profile()));
  await assertFails(setDoc(doc(db, 'customers/another'), profile()));
  const apple = env.authenticatedContext('apple').firestore();
  await assertSucceeds(setDoc(doc(apple, 'customers/apple'), { ...profile(), authProvider: 'apple', email: null }));
});

test('profile updates enforce types, size, immutable identity and server timestamps', async () => {
  const ref = doc(client('alice'), 'customers/alice');
  for (const changes of [
    { firstName: 42 }, { firstName: 'A' }, { firstName: 'A'.repeat(51) },
    { lastName: [] }, { lastName: 'A'.repeat(51) }, { phone: {} }, { phone: '1'.repeat(21) },
    { dateOfBirth: false }, { dateOfBirth: 'x'.repeat(11) },
    { profileImageUrl: 'x'.repeat(2049) }, { marketingConsent: 'yes' },
    { pushNotificationsEnabled: 'yes' }, { businessId: 'other' }, { email: 'other@example.com' },
    { authProvider: 'phone' }, { status: 'suspended' }, { role: 'owner' },
  ]) await assertFails(updateDoc(ref, { ...changes, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { firstName: 'Jamie', updatedAt: 'today' }));
  await assertSucceeds(updateDoc(ref, { firstName: 'Jamie', lastName: null, phone: null, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(client('bob'), 'customers/alice'), { firstName: 'Bob', updatedAt: serverTimestamp() }));
  await assertFails(getDoc(doc(client('bob'), 'customers/alice')));
});

function acceptInvitation(db, uid) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'businesses/cafe/invitations/invite'), {
    status: 'accepted', acceptedBy: uid, acceptedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'businesses/cafe/members', uid), {
    uid, businessId: 'cafe', invitationId: 'invite', name: 'Alex', email: 'alex@example.com',
    role: 'staff', active: true, createdBy: 'owner', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return batch.commit();
}

test('unverified email cannot read or accept an invitation; verified acceptance remains atomic', async () => {
  const unverified = client('new', false);
  await assertFails(getDoc(doc(unverified, 'businesses/cafe/invitations/invite')));
  await assertFails(getDocs(query(collection(unverified, 'businesses/cafe/invitations'), where('email', '==', 'alex@example.com'))));
  await assertFails(acceptInvitation(unverified, 'new'));
  const verified = client('new');
  await assertSucceeds(getDoc(doc(verified, 'businesses/cafe/invitations/invite')));
  await assertFails(updateDoc(doc(verified, 'businesses/cafe/invitations/invite'), {
    status: 'accepted', acceptedBy: 'new', acceptedAt: serverTimestamp(),
  }));
  await assertSucceeds(acceptInvitation(verified, 'new'));
});

test('pending account deletion blocks personal coupons and profile writes with existing sessions', async () => {
  const db = client('alice');
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'customerAccountDeletions/alice'), { status: 'pending' }));
  await assertFails(getDoc(doc(db, 'coupons/personal')));
  await assertFails(updateDoc(doc(db, 'customers/alice'), { firstName: 'Jamie', updatedAt: serverTimestamp() }));
});


test('push tokens validate both creation and updates and preserve ownership', async () => {
  const db = client('alice');
  const ref = doc(db, 'pushTokens/alice_device');
  const token = () => ({ businessId: 'cafe', customerId: 'alice', token: 'ExponentPushToken[test]', platform: 'iOS', deviceName: null, active: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  for (const changes of [{ token: '' }, { token: 'x'.repeat(4097) }, { active: 'yes' }, { platform: [] }, { deviceName: 'x'.repeat(201) }, { extra: 'unbounded' }, { customerId: 'bob' }]) {
    await assertFails(setDoc(ref, { ...token(), ...changes }));
  }
  await assertSucceeds(setDoc(ref, token()));
  for (const changes of [{ token: 'another' }, { active: 'yes' }, { platform: [] }, { extra: true }, { customerId: 'bob' }, { updatedAt: 'today' }]) {
    await assertFails(updateDoc(ref, { updatedAt: serverTimestamp(), ...changes }));
  }
  await assertFails(updateDoc(doc(client('bob'), 'pushTokens/alice_device'), { active: false, updatedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(ref, token()));
});

test('notification read markers accept only server time for the owner', async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'notifications/note'), { businessId: 'cafe', customerId: 'alice', readAt: null }));
  const ref = doc(client('alice'), 'notifications/note');
  for (const readAt of ['invalid', {}, null]) await assertFails(updateDoc(ref, { readAt }));
  await assertFails(updateDoc(doc(client('bob'), 'notifications/note'), { readAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(ref, { readAt: serverTimestamp() }));
});
