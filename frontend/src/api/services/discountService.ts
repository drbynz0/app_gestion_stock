import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {Discount} from '@app-types/models';

/**
 * Le modèle backend stocke product_id/product_name/product_category en
 * champs "plats" (pas de ForeignKey), donc le serializer ('__all__') les
 * attend tous les trois explicitement à l'écriture — le frontend doit
 * les renseigner lui-même à partir du produit sélectionné.
 */
export type DiscountInput = Omit<Discount, 'id'>;

export const discountService = {
  list: () => apiClient.get<Discount[]>(ENDPOINTS.discounts).then(r => r.data),
  get: (id: number) => apiClient.get<Discount>(ENDPOINTS.discount(id)).then(r => r.data),
  create: (payload: DiscountInput) =>
    apiClient.post<Discount>(ENDPOINTS.discounts, payload).then(r => r.data),
  update: (id: number, payload: Partial<DiscountInput>) =>
    apiClient.patch<Discount>(ENDPOINTS.discount(id), payload).then(r => r.data),
  remove: (id: number) => apiClient.delete(ENDPOINTS.discount(id)),
};
