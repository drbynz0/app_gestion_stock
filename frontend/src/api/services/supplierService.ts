import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {Supplier} from '@app-types/models';

/**
 * Écriture : 'products' est une liste d'IDs de produits (write_only).
 * Lecture : le backend renvoie aussi 'products_details' avec les objets
 * Product complets (voir SupplierSerializer) — utile pour afficher le
 * catalogue lié à un fournisseur sans requête supplémentaire.
 */
export type SupplierInput = {
  ice: string;
  name_respo: string;
  name_ent: string;
  email: string;
  phone: string;
  address: string;
  products: number[];
};

export const supplierService = {
  list: () => apiClient.get<Supplier[]>(ENDPOINTS.suppliers).then(r => r.data),
  get: (id: number) => apiClient.get<Supplier>(ENDPOINTS.supplier(id)).then(r => r.data),
  create: (payload: SupplierInput) =>
    apiClient.post<Supplier>(ENDPOINTS.suppliers, payload).then(r => r.data),
  update: (id: number, payload: Partial<SupplierInput>) =>
    apiClient.patch<Supplier>(ENDPOINTS.supplier(id), payload).then(r => r.data),
  remove: (id: number) => apiClient.delete(ENDPOINTS.supplier(id)),
};
