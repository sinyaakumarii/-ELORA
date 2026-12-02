export type ProductCategory = 'Men' | 'Women' | 'Unisex' | 'Luxury & Gift';

export type FragranceFamily =
  | 'Oud & Woods'
  | 'Floral Bouquet'
  | 'Amber & Resin'
  | 'Fresh Citrus & Musk';

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: ProductCategory;
  fragrance_family: FragranceFamily;
  top_notes: string;
  middle_notes: string;
  base_notes: string;
  bottle_size: string;
  price: number;
  stock: number;
  image_url: string;
  featured: boolean;
  archived: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  created_at: string;
}

export interface CartItemRow {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  product: Product;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export type OrderStatus =
  | 'Confirmed'
  | 'Preparing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  address: string;
  city: string;
  total_amount: number;
  status: OrderStatus;
  payment_method: string;
  created_at: string;
  order_items?: OrderItem[];
}

export interface CheckoutResult {
  order_id: string;
  order_number: string;
  total_amount: number;
  status: string;
  payment_method: string;
  created_at: string;
}

export interface AdminRecentOrder {
  id: string;
  order_number: string;
  customer_name: string;
  city: string;
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  item_count: number;
}

export interface AdminSalesPoint {
  day: string;
  label: string;
  orders_count: number;
  revenue: number;
}

export interface AdminBestSeller {
  product_id: string;
  product_name: string;
  units_sold: number;
  revenue: number;
  image_url: string | null;
  category: ProductCategory | null;
}

export interface AdminDashboardStats {
  total_products: number;
  archived_products: number;
  total_customers: number;
  total_orders: number;
  total_revenue: number;
  pending_orders: number;
  delivered_orders: number;
  low_stock_products: number;
  out_of_stock_products: number;
  recent_orders: AdminRecentOrder[];
  sales_series: AdminSalesPoint[];
  best_selling_perfumes: AdminBestSeller[];
}

export interface AdminCustomerSummary {
  id: string;
  full_name: string;
  created_at: string;
  total_orders: number;
  total_spending: number;
  is_admin: boolean;
}

export interface DeleteArchiveResult {
  action: 'deleted' | 'archived';
  product_id: string;
  reason: string;
}

