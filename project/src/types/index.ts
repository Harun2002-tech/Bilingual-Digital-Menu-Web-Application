export type Category =
  | 'all'
  | 'breakfast'
  | 'juice'
  | 'cake'
  | 'mouqeta'
  | 'sandwich'
  | 'burgers'
  | 'club_sandwich'
  | 'pizza'
  | 'shiro'
  | 'rice'
  | 'salad'
  | 'fish'
  | 'pasta'
  | 'fruit_mix'
  | 'cold_drinks'
  | 'coffee'
  | 'hot_drinks';

export type Diet = 'all' | 'fasting' | 'non_fasting';

export interface MenuItem {
  id: string;
  name_en: string;
  name_am: string;
  description_en: string;
  description_am: string;
  price: number;
  category: string;
  image_url: string;
  is_special: boolean;
  badge_en: string | null;
  badge_am: string | null;
  diet: string;
  is_available: boolean;
  created_at: string;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export type Language = 'en' | 'am';

export type NavRoute = 'home' | 'menu' | 'orders' | 'profile';

export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'cancelled';

export interface Order {
  id: string;
  customer_name: string;
  table_number: string | null;
  items_json: OrderItem[];
  total_price: number;
  status: string;
  created_at: string;
  payment_status?: PaymentStatus | null;
  payment_provider?: string | null;
  payment_method?: string | null;
  tx_ref?: string | null;
  chapa_reference?: string | null;
  paid_at?: string | null;
}

export interface OrderItem {
  name_en: string;
  name_am: string;
  price: number;
  quantity: number;
  image_url: string;
}

export interface ServiceRequest {
  id: string;
  request_type: string;
  table_number: string | null;
  status: string;
  created_at: string;
}

export interface CustomerOrder {
  id: string;
  items_json: OrderItem[];
  total_price: number;
  status: string;
  payment_status: PaymentStatus | null;
  table_number: string | null;
  created_at: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';
