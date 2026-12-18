import {NavigatorScreenParams} from '@react-navigation/native';

export type AuthStackParamList = {
  MobileOnboardingTour: undefined;
  Login: undefined;
  AppOverview: undefined;
  CompanyOnboarding: undefined;
  ForgotPassword: undefined;
  VerifyCode: {email: string};
  ResetPassword: {email: string; code: string};
};

export type SetupStackParamList = {
  Setup: undefined;
};

export type ProductsStackParamList = {
  ProductList: undefined;
  ProductDetail: {productId: number; returnToSearch?: boolean};
  ProductForm: {productId?: number};
  CategoryList: {searchQuery?: string; focusId?: number; fromSearch?: boolean} | undefined;
  CategoryForm: {categoryId?: number};
};

export type StockMovementsStackParamList = {
  StockMovementList: undefined;
  NewMovement: undefined;
};

export type InventoriesStackParamList = {
  InventoryList: undefined;
  InventoryDetail: {inventoryId: number; returnToSearch?: boolean};
  InventoryNew: undefined;
};

export type InternalOrdersStackParamList = {
  InternalOrderList: undefined;
  InternalOrderDetail: {orderId: number; returnToSearch?: boolean};
  InternalOrderForm: {orderId?: number};
};

export type ExternalOrdersStackParamList = {
  ExternalOrderList: undefined;
  ExternalOrderDetail: {orderId: number; returnToSearch?: boolean};
  ExternalOrderForm: {orderId?: number};
};

export type CustomersStackParamList = {
  CustomerList: {searchQuery?: string; focusId?: number; fromSearch?: boolean} | undefined;
  CustomerForm: {customerId?: number};
};

export type SuppliersStackParamList = {
  SupplierList: {searchQuery?: string; focusId?: number; fromSearch?: boolean} | undefined;
  SupplierForm: {supplierId?: number};
};

export type InvoicesStackParamList = {
  InvoiceTabs: undefined;
  InvoiceDetail: {invoiceId: number; invoiceType: 'client' | 'fournisseur'; returnToSearch?: boolean};
};

export type SellersStackParamList = {
  SellerList: undefined;
  SellerDetail: {sellerId: number; returnToSearch?: boolean};
  SellerForm: {sellerId?: number};
};

export type DiscountsStackParamList = {
  DiscountList: {searchQuery?: string; focusId?: number; fromSearch?: boolean} | undefined;
  DiscountForm: {discountId?: number};
};

export type DeliveryNotesStackParamList = {
  DeliveryNoteList: undefined;
  DeliveryNoteDetail: {noteId: number; returnToSearch?: boolean};
  /** orderId : pré-remplit le bon depuis une commande client existante (voir DeliveryNoteFormScreen) */
  DeliveryNoteForm: {noteId?: number; orderId?: number};
};

export type ProfileStackParamList = {
  ProfileMain: undefined;
  EditProfile: undefined;
};

export type DrawerParamList = {
  Dashboard: undefined;
  Statistics: undefined;
  Products: NavigatorScreenParams<ProductsStackParamList> | undefined;
  StockMovements: {searchQuery?: string; focusId?: number; fromSearch?: boolean} | undefined;
  StockReturns: {focusReturnId?: number; fromSearch?: boolean} | undefined;
  Alerts: undefined;
  Inventories: {focusInventoryId?: number; fromSearch?: boolean} | undefined;
  InternalOrders: NavigatorScreenParams<InternalOrdersStackParamList> | undefined;
  ExternalOrders: NavigatorScreenParams<ExternalOrdersStackParamList> | undefined;
  Customers: NavigatorScreenParams<CustomersStackParamList> | undefined;
  Suppliers: NavigatorScreenParams<SuppliersStackParamList> | undefined;
  Invoices: NavigatorScreenParams<InvoicesStackParamList> | undefined;
  Discounts: NavigatorScreenParams<DiscountsStackParamList> | undefined;
  DeliveryNotes: NavigatorScreenParams<DeliveryNotesStackParamList> | undefined;
  Historical: {searchQuery?: string; fromSearch?: boolean} | undefined;
  Watched: undefined;
  Sellers: NavigatorScreenParams<SellersStackParamList> | undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined;
  Settings: undefined;
  Storefront: undefined;
  Assistant: undefined;
  GlobalSearch: undefined;
};


export type RootStackParamList = {
  Setup: undefined;
  Auth: undefined;
  Main: undefined;
};
