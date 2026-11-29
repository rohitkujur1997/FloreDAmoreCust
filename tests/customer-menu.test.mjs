import { readFileSync } from 'node:fs';
import { before, beforeEach, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, where, setDoc, updateDoc, deleteDoc, Timestamp, serverTimestamp, deleteField } from 'firebase/firestore';

let env;
const category = { id: 'coffee', businessId: 'cafe', name: 'Coffee', active: true, sortOrder: 1, createdAt: Timestamp.now(), updatedAt: Timestamp.now() };
const dish = { id: 'latte', businessId: 'cafe', categoryId: 'coffee', name: 'Latte', description: 'Coffee with milk', price: 140, imageUrl: null, taxMode: 'inclusive', taxRate: 5, taxName: 'GST', trackStock: false, stockQuantity: null, favourite: false, active: true, available: true, sortOrder: 1, createdAt: Timestamp.now(), updatedAt: Timestamp.now() };
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-customer-rules', firestore: { rules: readFileSync(process.env.MENU_RULES_FILE || 'firestore.shared.rules', 'utf8') } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    for (const [id, businessId, status] of [['alice', 'cafe', 'active'], ['other', 'other', 'active'], ['blocked', 'cafe', 'disabled']]) await setDoc(doc(db, 'customers', id), { businessId, status });
    for (const role of ['owner', 'manager', 'staff']) await setDoc(doc(db, 'businesses/cafe/members', role), { businessId: 'cafe', active: true, role });
    for (const name of ['menuCategories', 'menuItems']) {
      const value = name === 'menuItems' ? dish : category;
      for (const [id, data] of [['live', value], ['inactive', { ...value, active: false }], ['wrong-business', { ...value, businessId: 'other' }]]) await setDoc(doc(db, 'businesses/cafe', name, id), data);
      await setDoc(doc(db, 'businesses/other', name, 'live'), { ...value, businessId: 'other' });
    }
    await setDoc(doc(db, 'businesses/cafe/menuItems/latte'), dish);
  });
});
test('customers can query active menu data only in their own branch', async () => {
  const db = env.authenticatedContext('alice').firestore();
  for (const name of ['menuCategories', 'menuItems']) {
    const path = `businesses/cafe/${name}`;
    await assertSucceeds(getDoc(doc(db, path, 'live')));
    const result = await assertSucceeds(getDocs(query(collection(db, path), where('businessId', '==', 'cafe'), where('active', '==', true))));
    assert.ok(result.docs.every(doc => doc.get('active') === true && doc.get('businessId') === 'cafe'));
    await assertFails(getDocs(collection(db, path)));
    await assertFails(getDoc(doc(db, path, 'inactive')));
    await assertFails(getDoc(doc(db, path, 'wrong-business')));
    await assertFails(getDoc(doc(db, `businesses/other/${name}/live`)));
    await assertFails(getDocs(query(collection(db, `businesses/other/${name}`), where('businessId', '==', 'other'), where('active', '==', true))));
  }
});
test('anonymous, inactive and other-branch customers cannot read menu data', async () => {
  for (const context of [env.unauthenticatedContext(), env.authenticatedContext('blocked'), env.authenticatedContext('other'), env.authenticatedContext('unknown')]) {
    for (const name of ['menuCategories', 'menuItems']) {
      await assertFails(getDoc(doc(context.firestore(), `businesses/cafe/${name}/live`)));
      await assertFails(getDocs(query(collection(context.firestore(), `businesses/cafe/${name}`), where('businessId', '==', 'cafe'), where('active', '==', true))));
    }
  }
});
test('customers cannot create, modify or delete menu entries', async () => {
  const db = env.authenticatedContext('alice').firestore();
  for (const name of ['menuCategories', 'menuItems']) {
    await assertFails(setDoc(doc(db, `businesses/cafe/${name}/new`), name === 'menuItems' ? dish : category));
    await assertFails(updateDoc(doc(db, `businesses/cafe/${name}/live`), { price: 1, active: true, updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(db, `businesses/cafe/${name}/live`)));
  }
});
test('staff retains access to inactive menu entries but cannot edit video metadata', async () => {
  const db = env.authenticatedContext('staff').firestore();
  await assertSucceeds(getDoc(doc(db, 'businesses/cafe/menuItems/inactive')));
  await assertSucceeds(getDocs(collection(db, 'businesses/cafe/menuItems')));
  await assertFails(updateDoc(doc(db, 'businesses/cafe/menuItems/latte'), { videoUrl: 'https://example.com/latte.mp4', updatedAt: serverTimestamp() }));
});
test('managers can add or remove valid video URLs, rejecting unsafe values on create and update', async () => {
  const db = env.authenticatedContext('manager').firestore();
  const path = doc(db, 'businesses/cafe/menuItems/latte');
  for (const videoUrl of ['https://example.com/latte.mp4', null, deleteField()]) await assertSucceeds(updateDoc(path, { videoUrl, updatedAt: serverTimestamp() }));
  for (const videoUrl of ['http://example.com/video.mp4', 'javascript:alert(1)', 42, 'https://example.com/' + 'a'.repeat(2048)]) {
    await assertFails(updateDoc(path, { videoUrl, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db, 'businesses/cafe/menuItems/new'), { ...dish, id: 'new', videoUrl, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  }
  await assertSucceeds(setDoc(doc(db, 'businesses/cafe/menuItems/new'), { ...dish, id: 'new', videoUrl: 'https://example.com/new.mp4', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(path, { businessId: 'other', updatedAt: serverTimestamp() }));
});

test('shared customers browse each registered active branch without changing profile or exposing drafts', async () => {
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, 'customers/shared'), { businessId: 'flore-damore', status: 'active' });
    for (const [id, active] of [['cafe', true], ['other', false]]) await setDoc(doc(db, 'organizations/flore-damore/branches', id), { businessId: id, name: id, active });
  });
  const db = env.authenticatedContext('shared').firestore();
  for (const name of ['menuCategories', 'menuItems']) {
    const result = await assertSucceeds(getDocs(query(collection(db, `businesses/cafe/${name}`), where('businessId', '==', 'cafe'), where('active', '==', true))));
    assert.ok(result.size > 0);
    await assertFails(getDoc(doc(db, `businesses/cafe/${name}/inactive`)));
    await assertFails(getDoc(doc(db, `businesses/other/${name}/live`)));
    await assertFails(updateDoc(doc(db, `businesses/cafe/${name}/live`), { name: 'Changed' }));
  }
});

test('owned bills from different branches are readable by new and legacy queries, never another customer', async () => {
  await env.withSecurityRulesDisabled(async context => {
    for (const branch of ['cafe', 'real']) await setDoc(doc(context.firestore(), 'customerOrders', branch), { businessId: branch, customerId: 'alice', createdAt: Timestamp.now() });
    await setDoc(doc(context.firestore(), 'customerOrders/another'), { businessId: 'real', customerId: 'other' });
  });
  const db = env.authenticatedContext('alice').firestore();
  const all = await assertSucceeds(getDocs(query(collection(db, 'customerOrders'), where('customerId', '==', 'alice'))));
  assert.equal(all.size, 2);
  const legacy = await assertSucceeds(getDocs(query(collection(db, 'customerOrders'), where('customerId', '==', 'alice'), where('businessId', '==', 'cafe'))));
  assert.equal(legacy.size, 1);
  await assertSucceeds(getDoc(doc(db, 'customerOrders/real')));
  await assertFails(getDoc(doc(db, 'customerOrders/another')));
  await assertFails(getDocs(collection(db, 'customerOrders')));
});
