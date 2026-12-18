import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {ExternalOrder, OrderItem, OrderStatus, PaymentMethod} from '@app-types/models';

export interface ExternalOrderInput {
  order_num: string;
  supplier_id: number;
  supplier_name: string;
  payment_method: PaymentMethod;
  status: OrderStatus;
  total_price: number;
  total_paid: number;
  remaining_price: number;
  description?: string;
  /**
   * IMPORTANT : le serializer expose ce champ sous le nom "items" côté
   * JSON (source='external_items' en interne côté Django).
   */
  items: OrderItem[];
}

export interface ReceiveOrderLineInput {
  order_item_id: number;
  accepted_quantity: number;
  damaged_quantity?: number;
  notes?: string;
}

export interface ReceiveOrderPayload {
  location_id?: number;
  notes?: string;
  idempotency_key?: string;
  items?: ReceiveOrderLineInput[];
}

export const externalOrderService = {
  list: () => apiClient.get<ExternalOrder[]>(ENDPOINTS.externalOrders).then(r => r.data),

  get: (id: number) => apiClient.get<ExternalOrder>(ENDPOINTS.externalOrder(id)).then(r => r.data),

  create: (payload: ExternalOrderInput) =>
    apiClient.post<ExternalOrder>(ENDPOINTS.externalOrders, payload).then(r => r.data),

  update: (id: number, payload: Partial<ExternalOrderInput>) =>
    apiClient.patch<ExternalOrder>(ENDPOINTS.externalOrder(id), payload).then(r => r.data),

  receive: (id: number, payload?: ReceiveOrderPayload) =>
    apiClient
      .post<{detail: string; order: ExternalOrder}>(ENDPOINTS.externalOrderReceive(id), payload || {})
      .then(r => r.data),

  remove: (id: number) => apiClient.delete(ENDPOINTS.externalOrder(id)),
};
