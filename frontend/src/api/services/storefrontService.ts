import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';

export interface StorefrontConfig {
  enabled: boolean;
  slug: string;
  public_url: string;
  description: string;
  company_name: string;
  country?: string;
  city?: string;
  region?: string;
  island?: string;
  logo_uri: string;
  primary_color: string;
  currency: string;
  sector: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  website: string;
}

export interface StorefrontAnalytics {
  days: 7 | 30 | 90;
  visitors: number;
  visits: number;
  product_views: number;
  orders: number;
  top_products: Array<{product_id: number; product__name: string; views: number}>;
  daily: Array<{created_at__date: string; visits: number; product_views: number; orders: number}>;
}

export interface StorefrontProduct {
  id: number;
  name: string;
  marque: string;
  code: string;
  category: string;
  stock: number;
  available: boolean;
  storefront_visible: boolean;
  image: string | null;
}

export interface StorefrontProductPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: StorefrontProduct[];
}

export const storefrontService = {
  getConfig: () => apiClient.get<StorefrontConfig>(ENDPOINTS.storefrontManage).then(response => response.data),
  updateConfig: (payload: {enabled?: boolean; description?: string}) =>
    apiClient.patch<StorefrontConfig>(ENDPOINTS.storefrontManage, payload).then(response => response.data),
  getAnalytics: (days: 7 | 30 | 90) =>
    apiClient.get<StorefrontAnalytics>(ENDPOINTS.storefrontAnalytics, {params: {days}}).then(response => response.data),
  getProducts: (params: {page?: number; page_size?: number; q?: string} = {}) =>
    apiClient.get<StorefrontProductPage>(`${ENDPOINTS.storefrontManage}products/`, {params}).then(response => response.data),
  setProductVisibility: (productId: number, visible: boolean) =>
    apiClient.patch<StorefrontProduct>(`${ENDPOINTS.storefrontManage}products/${productId}/`, {visible}).then(response => response.data),
};
