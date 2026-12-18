import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {Category, Product, ProductVariantOption} from '@app-types/models';

import {Platform} from 'react-native';

export interface ProductFormValues {
  name: string;
  variants?: number;
  variant_options?: ProductVariantOption[];
  marque: string;
  code: string;
  category_id: number;
  stock: number;
  min_stock_threshold?: number;
  available?: boolean;
  purchase_price?: number | null;
  price: number;
  promo_price?: number | null;
  description?: string;
  on_promo?: boolean;
  removed_image_ids?: number[];
  /** Fichiers image locaux à uploader (uri/name/type ou File natif sur Web). */
  images?: {uri: string; name: string; type: string; file?: any}[];
}

/**
 * Le backend attend un multipart/form-data pour la création/mise à jour
 * de produit (le endpoint accepte aussi bien les champs texte que les
 * fichiers 'images' dans la même requête — voir products/views.py).
 */
async function buildProductFormData(payload: ProductFormValues): Promise<FormData> {
  const form = new FormData();
  form.append('name', payload.name);
  form.append('marque', payload.marque);
  form.append('code', payload.code);
  form.append('category_id', String(payload.category_id));
  form.append('stock', String(payload.stock));
  if (payload.min_stock_threshold !== undefined) {
    form.append('min_stock_threshold', String(payload.min_stock_threshold));
  }
  form.append('price', String(payload.price));
  if (payload.purchase_price !== undefined && payload.purchase_price !== null) {
    form.append('purchase_price', String(payload.purchase_price));
  }
  if (payload.removed_image_ids && payload.removed_image_ids.length > 0) {
    form.append('removed_image_ids', JSON.stringify(payload.removed_image_ids));
  }
  if (payload.variants !== undefined) form.append('variants', String(payload.variants));
  if (payload.variant_options !== undefined) {
    form.append('variant_options', JSON.stringify(payload.variant_options));
  }
  if (payload.available !== undefined) form.append('available', String(payload.available));
  if (payload.promo_price !== undefined && payload.promo_price !== null) {
    form.append('promo_price', String(payload.promo_price));
  }
  if (payload.description) form.append('description', payload.description);
  if (payload.on_promo !== undefined) form.append('on_promo', String(payload.on_promo));

  if (payload.images && payload.images.length > 0) {
    for (const img of payload.images) {
      if (Platform.OS === 'web') {
        if (img.file) {
          form.append('images', img.file, img.name || 'photo.jpg');
        } else if (img.uri && (img.uri.startsWith('blob:') || img.uri.startsWith('data:'))) {
          try {
            const res = await fetch(img.uri);
            const blob = await res.blob();
            form.append('images', blob, img.name || 'photo.jpg');
          } catch {
            // Ignorer si la conversion échoue
          }
        }
      } else {
        form.append('images', {uri: img.uri, name: img.name, type: img.type} as unknown as Blob);
      }
    }
  }
  return form;
}

export const productService = {
  list: () => apiClient.get<Product[]>(ENDPOINTS.productList).then(r => r.data),

  get: (id: number) => apiClient.get<Product>(ENDPOINTS.productDetail(id)).then(r => r.data),

  /** name/category sont des filtres optionnels appliqués côté serveur (icontains) */
  search: (params: {name?: string; category?: string}) =>
    apiClient.get<Product[]>(ENDPOINTS.productSearch, {params}).then(r => r.data),

  create: async (payload: ProductFormValues) => {
    const formData = await buildProductFormData(payload);
    return apiClient
      .post<Product>(ENDPOINTS.productCreate, formData)
      .then(r => r.data);
  },

  update: async (id: number, payload: ProductFormValues) => {
    const formData = await buildProductFormData(payload);
    return apiClient
      .put<Product>(ENDPOINTS.productUpdate(id), formData)
      .then(r => r.data);
  },

  remove: (id: number) => apiClient.delete(ENDPOINTS.productDelete(id)),
};

export const categoryService = {
  list: () => apiClient.get<Category[]>(ENDPOINTS.categoryList).then(r => r.data),
  get: (id: number) => apiClient.get<Category>(ENDPOINTS.categoryDetail(id)).then(r => r.data),
  create: (payload: {name: string; description?: string}) =>
    apiClient.post<Category>(ENDPOINTS.categoryCreate, payload).then(r => r.data),
  update: (id: number, payload: Partial<{name: string; description?: string}>) =>
    apiClient.patch<Category>(ENDPOINTS.categoryUpdate(id), payload).then(r => r.data),
  remove: (id: number) => apiClient.delete(ENDPOINTS.categoryDelete(id)),
};
