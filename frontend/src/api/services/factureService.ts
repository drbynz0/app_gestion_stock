import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {FactureClient, FactureFournisseur} from '@app-types/models';

export const factureClientService = {
  list: () => apiClient.get<FactureClient[]>(ENDPOINTS.facturesClient).then(r => r.data),
  get: (id: number) => apiClient.get<FactureClient>(ENDPOINTS.factureClient(id)).then(r => r.data),
};

export const factureFournisseurService = {
  list: () => apiClient.get<FactureFournisseur[]>(ENDPOINTS.facturesFournisseur).then(r => r.data),
  get: (id: number) =>
    apiClient.get<FactureFournisseur>(ENDPOINTS.factureFournisseur(id)).then(r => r.data),
};
