import { readCache } from "@/src/cache/read-cache";
import { type QueryConstraint, collection, doc, documentId, getDoc, getDocs, limit, orderBy, query, startAfter, Timestamp, where } from "firebase/firestore";
import { db } from "@/src/firebase/firestore";
import { auth } from "@/src/firebase/auth";
import type { Order, OrderCursor, OrderPage } from "./order.types";

function customerId() {
  if (!auth.currentUser) throw new Error("Please sign in to view your orders.");
  return auth.currentUser.uid;
}
function mapOrder(id: string, data: Record<string, unknown>): Order {
  return { ...data, id, createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : null } as Order;
}
export async function fetchOrderPage(cursor: OrderCursor | null = null, force = false): Promise<OrderPage> {
  const uid = customerId();
  return readCache.get(`orders:${uid}:${JSON.stringify(cursor)}`, 60_000, async () => {
  const constraints: QueryConstraint[] = [where("customerId", "==", uid), orderBy("createdAt", "desc"), orderBy(documentId(), "desc")];
  if (cursor) constraints.push(startAfter(new Timestamp(cursor.seconds, cursor.nanoseconds), cursor.id));
  const result = await getDocs(query(collection(db, "customerOrders"), ...constraints, limit(11)));
  const page = result.docs.slice(0, 10);
  const last = page.at(-1);
  const time = last?.get("createdAt") as Timestamp | undefined;
  return {
    orders: page.map(item => mapOrder(item.id, item.data())),
    nextCursor: result.size > 10 && last && time ? { id: last.id, seconds: time.seconds, nanoseconds: time.nanoseconds } : null,
  };
  }, force);
}
export async function getCustomerOrder(couponId: string): Promise<Order> {
  const uid = customerId();
  const snapshot = await getDoc(doc(db, "customerOrders", couponId));
  const data = snapshot.data();
  if (!data || data.customerId !== uid) throw new Error("Order unavailable.");
  return mapOrder(snapshot.id, data);
}
