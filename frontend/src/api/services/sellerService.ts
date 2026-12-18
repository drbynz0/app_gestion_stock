import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {SellerPrivileges, User} from '@app-types/models';

export type SellerInput = {
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  password: string;
  user_type?: 'ADMIN' | 'SELLER';
};

export const sellerService = {
  /** Réservé admin — ne renvoie que les comptes non-admin (is_staff=False) */
  list: () => apiClient.get<User[]>(ENDPOINTS.sellers).then(r => r.data),

  /** user_type='SELLER' est forcé côté serveur, inutile de l'envoyer */
  create: (payload: SellerInput) =>
    apiClient.post<User>(ENDPOINTS.sellerCreate, payload).then(r => r.data),

  update: (id: number, payload: Partial<SellerInput>) =>
    apiClient.patch<User>(ENDPOINTS.sellerUpdate(id), payload).then(r => r.data),

  remove: (id: number) => apiClient.delete(ENDPOINTS.sellerDelete(id)),

  /**
   * Il n'existe pas d'endpoint dédié aux privilèges : ils se mettent à
   * jour via PATCH sur /sellers/update/<id>/ avec un objet imbriqué
   * 'privileges' (voir RegisterSerializer.update côté backend).
   */
  updatePrivileges: (id: number, privileges: Partial<SellerPrivileges>) =>
    apiClient.patch<User>(ENDPOINTS.sellerUpdate(id), {privileges}).then(r => r.data),
};
