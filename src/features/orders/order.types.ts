

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "disabled";

export interface OrderItem {
  itemId?: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Order {
  id: string;
  businessId: string;
  customerId: string;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  couponId?: string;
  status: OrderStatus;
  source: "counter" | "app" | "website";
  createdAt: string | null;
  couponCode?: string;
  offerLabel?: string;
}

export interface OrderCursor { seconds: number; nanoseconds: number; id: string; }
export interface OrderPage { orders: Order[]; nextCursor: OrderCursor | null; }
