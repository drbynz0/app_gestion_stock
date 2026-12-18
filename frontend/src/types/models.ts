/**
 * Types alignés sur les modèles Django du backend (app_gestion_stock).
 * Toute modification du backend (nouveau champ, renommage) doit être
 * répercutée ici pour garder le typage fiable.
 */

// ---------- Auth / Users ----------
export type UserType = 'ADMIN' | 'SELLER';

export interface CompanyAccount {
  id: number;
  name: string;
  slug: string;
  company_username?: string | null;
  created_by?: number | null;
  is_active: boolean;
  currency: string;
  created_at: string;
  updated_at: string;
  user_count: number;
}

export interface CompanyMember {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  user_type: UserType;
  is_primary_admin?: boolean;
  date_joined: string;
  last_login?: string | null;
}

export interface CompanyAccountDetail extends CompanyAccount {
  creator: CompanyMember | null;
  members: CompanyMember[];
}

export interface SellerPrivileges {
  add_product: boolean;
  edit_product: boolean;
  delete_product: boolean;
  add_order: boolean;
  edit_order: boolean;
  delete_order: boolean;
  add_client: boolean;
  edit_client: boolean;
  delete_client: boolean;
  add_supplier: boolean;
  edit_supplier: boolean;
  delete_supplier: boolean;
  add_category: boolean;
  edit_category: boolean;
  delete_category: boolean;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  user_type: UserType;
  is_primary_admin?: boolean;
  phone?: string | null;
  phone_verified?: boolean;
  email_verified?: boolean;
  two_factor_enabled?: boolean;
  company_id?: number | null;
  company_name?: string | null;
  is_staff?: boolean;
  privileges?: SellerPrivileges | null;
}

// ---------- Products ----------
export interface Category {
  id: number;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: number;
  image: string; // URL
  // Le modèle backend a un champ is_main, mais ProductImageSerializer ne
  // l'expose pas (fields = ['id', 'image']) : le tri "-is_main" appliqué
  // côté serveur garantit néanmoins que images[0] est l'image principale.
}

export interface ProductVariantValue {
  label: string;
  hex?: string;
}

export interface ProductVariantOption {
  name: string;
  values: ProductVariantValue[];
}

export interface Product {
  id: number;
  name: string;
  variants: number;
  variant_options?: ProductVariantOption[];
  marque: string;
  code: string;
  category: Category;
  stock: number;
  reserved_stock?: number;
  available_stock?: number;
  min_stock_threshold?: number;
  available: boolean;
  storefront_visible?: boolean;
  purchase_price?: string | null;
  price: string; // DecimalField -> string côté DRF par défaut
  promo_price?: string | null;
  description?: string | null;
  on_promo: boolean;
  images: ProductImage[];
  created_at: string;
  updated_at: string;
}

export interface ProductCreateInput {
  name: string;
  variants?: number;
  marque: string;
  code: string;
  category_id: number;
  stock: number;
  available?: boolean;
  price: number;
  promo_price?: number | null;
  description?: string;
  on_promo?: boolean;
}

// ---------- Orders (internal = ventes clients) ----------
export type OrderStatus = 'pending' | 'processing' | 'toPay' | 'completed' | 'cancelled';
export type PaymentMethod = 'cash' | 'card' | 'virement' | 'cheque';
export type InternalOrderType = 'online' | 'inStore';

export interface OrderItem {
  id?: number;
  product?: number | null;
  product_ref: string;
  product_name: string;
  product_image?: string | null;
  quantity: number;
  received_quantity?: number;
  damaged_quantity?: number;
  remaining_quantity?: number;
  price: string;
}

export interface GoodsReceiptLine {
  id: number;
  order_item: number;
  product_name: string;
  product_ref: string;
  accepted_quantity: number;
  damaged_quantity: number;
  notes?: string;
}

export interface GoodsReceipt {
  id: number;
  order: number;
  location?: number | null;
  location_name?: string | null;
  received_by_name?: string;
  notes?: string;
  lines: GoodsReceiptLine[];
  created_at: string;
}

export interface Payment {
  id: number;
  order: number;
  amount: string;
  payment_method: PaymentMethod;
  date: string;
  description?: string | null;
}

export interface InternalOrder {
  id: number;
  order_num: string;
  client_id: number;
  client_name: string;
  client_email?: string;
  client_phone?: string;
  shipping_address?: string;
  source?: 'mobile' | 'storefront';
  fulfillment_method?: 'delivery' | 'pickup' | '';
  customer_consent_at?: string | null;
  type: InternalOrderType;
  date: string;
  payment_method: PaymentMethod;
  total_price: string;
  total_paid: string;
  remaining_price: string;
  status: OrderStatus;
  description?: string | null;
  items: OrderItem[];
  payments: Payment[];
  created_at: string;
  updated_at: string;
}

// ---------- Orders (external = achats fournisseurs) ----------
export interface ExternalOrder {
  id: number;
  order_num: string;
  supplier_id: number;
  supplier_name: string;
  date: string;
  payment_method: PaymentMethod;
  total_price: string;
  total_paid: string;
  remaining_price: string;
  status: OrderStatus;
  description?: string | null;
  /** Nommé "items" dans le JSON (le serializer utilise source='external_items' côté Django) */
  items: OrderItem[];
  receipts?: GoodsReceipt[];
  created_at: string;
  updated_at: string;
}

export type StockReturnType = 'CUSTOMER' | 'SUPPLIER';
export type StockReturnCondition = 'RESTOCK' | 'DAMAGED' | 'RETURN_TO_SUPPLIER' | 'SCRAP';

export interface StockReturn {
  id: number;
  product: {id: number; name: string; code: string; stock: number};
  return_type: StockReturnType;
  condition: StockReturnCondition;
  quantity: number;
  location?: {id: number; name: string; code: string} | null;
  reference: string;
  reason: string;
  movement?: number | null;
  created_by_name?: string;
  created_at: string;
}

export interface StockReturnCreateInput {
  product_id: number;
  return_type: StockReturnType;
  condition: StockReturnCondition;
  quantity: number;
  location_id?: number | null;
  reference?: string;
  reason?: string;
}

// ---------- Customers ----------
export type CustomerType = 'IND' | 'COMP';

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone_number: string;
  address: string;
  ice?: string | null;
  is_company: boolean;
  customer_type: CustomerType;
  created_at: string;
  updated_at: string;
}

// ---------- Suppliers ----------
export interface Supplier {
  id: number;
  ice: string;
  name_respo: string;
  name_ent: string;
  email: string;
  phone: string;
  address: string;
  products: number[];
}

// ---------- Factures ----------
export interface FactureClient {
  id: number;
  ref: string;
  order_num: string;
  client_id: number;
  client_name: string;
  amount: number;
  date: string;
  description?: string | null;
  is_internal: boolean;
  is_paid: boolean;
}

export interface FactureFournisseur {
  id: number;
  ref: string;
  order_num: string;
  supplier_id: number;
  supplier_name: string;
  amount: number;
  date: string;
  description?: string | null;
  is_internal: boolean;
  is_paid: boolean;
}

// ---------- Discounts ----------
export interface Discount {
  id: number;
  title: string;
  date_debut?: string | null;
  date_fin?: string | null;
  validity: string;
  product_id: number;
  product_name: string;
  product_category: number;
  images?: string | null;
  normal_price: number;
  promotion_price: number;
  description?: string | null;
}

// ---------- Delivery notes ----------
export interface DeliveryItem {
  id?: number;
  product_code: string;
  description: string;
  quantity: number;
  unit_price: number;
}

export interface DeliveryNote {
  id: number;
  note_number: string;
  date: string;
  client_id?: number | null;
  client_name: string;
  client_address: string;
  prepared_by: string;
  comments?: string | null;
  order_num: string;
  items: DeliveryItem[];
}

// ---------- Historical ----------
export interface Historical {
  id: number;
  description: string;
  icon: string;
  timestamp: string;
}

// ---------- Generic API helpers ----------
export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiError {
  detail?: string;
  [field: string]: unknown;
}

// ---------- Stock, Warehouses & Inventories ----------
export interface Warehouse {
  id: number;
  name: string;
  code: string;
  address?: string;
  is_active: boolean;
  created_at?: string;
}

export interface StockLocation {
  id: number;
  warehouse: number | Warehouse;
  name: string;
  code: string;
  is_active: boolean;
}

export interface StockBalance {
  id: number;
  product: Product;
  location: StockLocation;
  quantity: number;
  updated_at: string;
}

export type StockMovementType = 'RECEIPT' | 'ISSUE' | 'TRANSFER' | 'ADJUSTMENT' | 'INVENTORY';

export interface StockMovement {
  id: number;
  product: Product;
  movement_type: StockMovementType;
  quantity: number;
  from_location?: StockLocation | null;
  to_location?: StockLocation | null;
  reference?: string;
  reason?: string;
  created_by?: User;
  created_at: string;
}

export interface StockMovementCreateInput {
  product_id: number;
  movement_type: StockMovementType;
  quantity: number;
  from_location_id?: number | null;
  to_location_id?: number | null;
  reference?: string;
  reason?: string;
}

export type InventorySessionStatus = 'DRAFT' | 'COUNTING' | 'VALIDATED';

export interface InventoryLine {
  id: number;
  product: Product;
  location: StockLocation;
  expected_quantity: number | null;
  counted_quantity: number | null;
}

export interface InventorySession {
  id: number;
  warehouse: Warehouse;
  name: string;
  is_blind?: boolean;
  status: InventorySessionStatus;
  created_at: string;
  validated_at?: string | null;
  lines?: InventoryLine[];
}

export interface InventoryCreateInput {
  warehouse_id: number;
  name: string;
  is_blind?: boolean;
}

// ---------- Company Onboarding & Registration ----------
export interface CompanyRegistrationInput {
  company_name: string;
  username: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  warehouse_name?: string;
}

export interface CompanyRegistrationResponse {
  token: string;
  user: User;
  company: {
    id: number;
    name: string;
    slug: string;
  };
  warehouse: {
    id: number;
    name: string;
    code: string;
  };
}
