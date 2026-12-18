import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {Historical} from '@app-types/models';

export const historicalService = {
  list: (params?: {page?: number}) =>
    apiClient.get<Historical[]>(ENDPOINTS.historical, {params}).then(r => r.data),
  remove: (id: number) => apiClient.delete(ENDPOINTS.historicalDetail(id)),
};
