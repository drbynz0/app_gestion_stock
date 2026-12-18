import {apiClient} from '@api/client';

export type WatchedItemType =
  | 'product'
  | 'customer'
  | 'supplier'
  | 'internal_order'
  | 'external_order'
  | 'inventory'
  | 'delivery_note'
  | 'discount'
  | 'historical';

export interface WatchedItem {
  id: number;
  item_type: WatchedItemType;
  item_id: number;
  item_label: string;
  item_meta: string;
  created_at: string;
}

export interface ToggleResult {
  watching: boolean;
  item?: WatchedItem;
}

export const watchedService = {
  /** Liste tous les favoris, avec filtre optionnel par type */
  list: (item_type?: WatchedItemType) =>
    apiClient
      .get<WatchedItem[]>('/watched/', {params: item_type ? {item_type} : undefined})
      .then(r => r.data),

  /** Toggle : crée si absent, supprime si présent */
  toggle: (data: {
    item_type: WatchedItemType;
    item_id: number;
    item_label: string;
    item_meta?: string;
  }) =>
    apiClient.post<ToggleResult>('/watched/toggle/', data).then(r => r.data),
};
