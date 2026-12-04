export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type SizeKey = (typeof SIZES)[number];

export const CATEGORIES = [
  "Clubs",
  "National Teams",
  "Retro",
  "Kids",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const ORDER_STATUSES = [
  "New",
  "Confirmed",
  "Delivered",
  "Cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = [
  "Pay on Delivery",
  "Mobile Money",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type StockMap = Record<SizeKey, number>;

export interface Jersey {
  id: string;
  name: string;
  price: number;
  category: Category;
  description: string;
  images: string[];
  stock: StockMap;
  is_sold_out: boolean;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  jerseyId: string;
  jerseyName: string;
  price: number;
  size: SizeKey;
  quantity: number;
  image: string;
  maxStock: number;
}

export interface OrderItem {
  jerseyId: string;
  jerseyName: string;
  size: SizeKey;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  alt_phone?: string;
  region: string;
  town_area: string;
  landmark: string;
  notes?: string;
  payment_method: PaymentMethod;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  created_at: string;
}

export interface CreateOrderPayload {
  customer_name: string;
  phone: string;
  alt_phone?: string;
  region: string;
  town_area: string;
  landmark: string;
  notes?: string;
  payment_method: PaymentMethod;
  items: Array<{
    jerseyId: string;
    size: SizeKey;
    quantity: number;
  }>;
}
