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

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  address: string;
  city: string;
  total_amount: number;
  status: 'Confirmed' | 'Preparing' | 'Dispatched' | 'Delivered' | 'Cancelled';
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
