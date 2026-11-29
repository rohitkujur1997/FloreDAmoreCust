import {readFileSync} from 'node:fs';
import {before, beforeEach, after, test} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {doc, setDoc, getDoc, getDocs, updateDoc, collection, query, where, orderBy, documentId, limit, startAfter, Timestamp, serverTimestamp} from 'firebase/firestore';
let env;
const date = Timestamp.fromMillis(1800000000000);
const receipt = {businessId:'cafe', customerId:'alice', sourceOrderId:'order', orderNumber:'1', items:[{name:'Coffee', quantity:1, unitPrice:100, totalPrice:100}], subtotal:100, discountAmount:10, taxAmount:0, totalAmount:90, couponId:'coupon', couponCode:'FDA-TEST', offerLabel:'Coffee', status:'completed', source:'counter', createdAt:date};
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-customer-rules',firestore:{rules:readFileSync('firestore.shared.rules','utf8')}});});
after(async()=>{await env.cleanup();});
beforeEach(async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async c=>{
  const db=c.firestore();
  await setDoc(doc(db,'customers/alice'),{businessId:'cafe',status:'active'});
  await setDoc(doc(db,'customers/bob'),{businessId:'cafe',status:'active'});
  await setDoc(doc(db,'businesses/cafe/members/staff'),{businessId:'cafe',active:true,role:'staff'});
  await setDoc(doc(db,'coupons/coupon'),{businessId:'cafe',customerId:'alice',status:'redeemed',displayCode:'FDA-TEST',offerLabel:'Coffee'});
  await setDoc(doc(db,'businesses/cafe/redemptions/coupon'),{businessId:'cafe',couponToken:'coupon',orderId:'order'});
  await setDoc(doc(db,'businesses/cafe/orders/order'),{businessId:'cafe',status:'paid',coupon:{token:'coupon'},subtotal:100,discountTotal:10,taxTotal:0,grandTotal:90,paidAt:date});
 });
});
test('staff can create a verified paid coupon receipt, customer can read it',async()=>{
 await assertSucceeds(setDoc(doc(env.authenticatedContext('staff').firestore(),'customerOrders/coupon'),receipt));
 await assertSucceeds(getDoc(doc(env.authenticatedContext('alice').firestore(),'customerOrders/coupon')));
 await assertFails(getDoc(doc(env.authenticatedContext('bob').firestore(),'customerOrders/coupon')));
 await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'customerOrders/coupon')));
});
test('forged receipts, receipt edits and internal fields are rejected',async()=>{
 const staff=env.authenticatedContext('staff').firestore();
 await assertFails(setDoc(doc(env.authenticatedContext('alice').firestore(),'customerOrders/coupon'),receipt));
 for(const override of [{customerId:'bob'},{totalAmount:1},{sourceOrderId:'another'},{businessId:'other'},{staffNotes:'private'}]) await assertFails(setDoc(doc(staff,'customerOrders/coupon'),{...receipt,...override}));
 await assertSucceeds(setDoc(doc(staff,'customerOrders/coupon'),receipt));
 await assertFails(updateDoc(doc(staff,'customerOrders/coupon'),{totalAmount:1}));
});
test('customer cannot access raw POS data',async()=>{
 const db=env.authenticatedContext('alice').firestore();
 await assertFails(getDoc(doc(db,'businesses/cafe/orders/order')));
 await assertFails(getDoc(doc(db,'businesses/cafe/redemptions/coupon')));
});
test('paginated Spark queries return ten owned receipts, even with tied dates',async()=>{
 await env.withSecurityRulesDisabled(async c=>{
  for(let i=0;i<22;i++) await setDoc(doc(c.firestore(),`customerOrders/receipt-${String(i).padStart(2,'0')}`),receipt);
  await setDoc(doc(c.firestore(),'customerOrders/other'),{...receipt,customerId:'bob'});
 });
 const db=env.authenticatedContext('alice').firestore();
 const base=[where('businessId','==','cafe'),where('customerId','==','alice'),orderBy('createdAt','desc'),orderBy(documentId(),'desc')];
 const first=await assertSucceeds(getDocs(query(collection(db,'customerOrders'),...base,limit(11))));
 const cursor=first.docs[9];
 const second=await getDocs(query(collection(db,'customerOrders'),...base,startAfter(cursor.get('createdAt'),cursor.id),limit(11)));
 assert.equal(first.size,11);assert.equal(second.size,11);
 assert.equal(new Set([...first.docs.slice(0,10),...second.docs.slice(0,10)].map(d=>d.id)).size,20);
 const last=second.docs[9];
 const third=await getDocs(query(collection(db,'customerOrders'),...base,startAfter(last.get('createdAt'),last.id),limit(11)));
 assert.equal(third.size,2);
 await assertFails(getDocs(query(collection(db,'customerOrders'),orderBy('createdAt'),limit(10))));
});

test('staff queue permissions enforce customer ownership and protect delivery state', async()=>{
 const staff=env.authenticatedContext('staff').firestore();
 const alice=env.authenticatedContext('alice').firestore();
 const notice={businessId:'cafe',customerId:'alice',title:'Coupon redeemed',body:'Ready',type:'coupon',data:{couponId:'coupon'},promotional:false,readAt:null,createdAt:serverTimestamp(),pushStatus:'pending',pushAttempts:0,pushLeaseUntil:null,deliveredTokens:[]};
 await assertSucceeds(getDoc(doc(staff,'notifications/new')));
 await assertFails(setDoc(doc(alice,'notifications/new'),notice));
 await assertFails(setDoc(doc(staff,'notifications/wrong'),{...notice,customerId:'bob'}));
 await assertSucceeds(setDoc(doc(staff,'notifications/new'),notice));
 await assertSucceeds(getDocs(query(collection(staff,'notifications'),where('businessId','==','cafe'),where('pushStatus','in',['pending','sending']),orderBy('createdAt'),limit(25))));
 await assertSucceeds(updateDoc(doc(staff,'notifications/new'),{pushStatus:'sending',pushAttempts:1,pushLeaseUntil:Timestamp.now(),pushUpdatedAt:serverTimestamp()}));
 await assertFails(updateDoc(doc(alice,'notifications/new'),{pushStatus:'sent'}));
 await assertFails(updateDoc(doc(staff,'notifications/new'),{title:'Rewritten'}));
 await assertFails(getDoc(doc(env.authenticatedContext('outsider').firestore(),'notifications/new')));
});
test('only managers announce offers and staff tokens stay business scoped',async()=>{
 await env.withSecurityRulesDisabled(async c=>{
  const db=c.firestore();
  await setDoc(doc(db,'businesses/cafe/members/manager'),{businessId:'cafe',active:true,role:'manager'});
  await setDoc(doc(db,'businesses/cafe/campaigns/offer'),{audience:'public',status:'active'});
  await setDoc(doc(db,'pushTokens/device'),{businessId:'cafe',customerId:'alice',token:'ExponentPushToken[test]',active:true});
  await setDoc(doc(db,'pushTokens/other'),{businessId:'other',customerId:'other',token:'ExponentPushToken[other]',active:true});
 });
 const staff=env.authenticatedContext('staff').firestore();
 const manager=env.authenticatedContext('manager').firestore();
 const notice={businessId:'cafe',customerId:'alice',title:'Offer',body:'New',type:'offer',data:{offerId:'offer'},promotional:true,readAt:null,createdAt:serverTimestamp(),pushStatus:'pending',pushAttempts:0,pushLeaseUntil:null,deliveredTokens:[]};
 await assertFails(setDoc(doc(staff,'notifications/offer'),notice));
 await assertSucceeds(setDoc(doc(manager,'notifications/offer'),notice));
 await assertSucceeds(getDocs(query(collection(manager,'customers'),where('businessId','==','cafe'),orderBy(documentId()),limit(100))));
 await assertSucceeds(getDocs(query(collection(staff,'pushTokens'),where('businessId','==','cafe'),where('customerId','==','alice'))));
 await assertFails(getDoc(doc(staff,'pushTokens/other')));
 await assertSucceeds(updateDoc(doc(staff,'pushTokens/device'),{active:false,updatedAt:serverTimestamp()}));
 await assertFails(updateDoc(doc(staff,'pushTokens/device'),{token:'replacement',updatedAt:serverTimestamp()}));
});
