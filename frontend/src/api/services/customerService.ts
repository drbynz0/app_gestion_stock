import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {Customer} from '@app-types/models';

export type CustomerInput = Omit<Customer, 'id' | 'created_at' | 'updated_at'>;

export const customerService = {
  list: () => apiClient.get<Customer[]>(ENDPOINTS.customerList).then(r => r.data),
  create: (payload: CustomerInput) =>
    apiClient.post<Customer>(ENDPOINTS.customerList, payload).then(r => r.data),
  get: (id: number) => apiClient.get<Customer>(ENDPOINTS.customerDetail(id)).then(r => r.data),
  update: (id: number, payload: Partial<CustomerInput>) =>
    apiClient.patch<Customer>(ENDPOINTS.customerDetail(id), payload).then(r => r.data),
  remove: (id: number) => apiClient.delete(ENDPOINTS.customerDetail(id)),
};
