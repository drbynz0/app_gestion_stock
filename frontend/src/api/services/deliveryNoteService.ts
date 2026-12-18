import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {DeliveryNote} from '@app-types/models';

export type DeliveryNoteInput = Omit<DeliveryNote, 'id'>;

export const deliveryNoteService = {
  list: () => apiClient.get<DeliveryNote[]>(ENDPOINTS.deliveryNotes).then(r => r.data),
  get: (id: number) => apiClient.get<DeliveryNote>(ENDPOINTS.deliveryNote(id)).then(r => r.data),
  create: (payload: DeliveryNoteInput) =>
    apiClient.post<DeliveryNote>(ENDPOINTS.deliveryNotes, payload).then(r => r.data),
  update: (id: number, payload: Partial<DeliveryNoteInput>) =>
    apiClient.patch<DeliveryNote>(ENDPOINTS.deliveryNote(id), payload).then(r => r.data),
  remove: (id: number) => apiClient.delete(ENDPOINTS.deliveryNote(id)),
};
