import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {InternalOrder, OrderItem, OrderStatus, Payment, PaymentMethod} from '@app-types/models';

/**
 * Champs requis par le backend à la création (aucun n'a de valeur par
 * défaut côté modèle Django) : order_num, status, total_price,
 * total_paid, remaining_price. Le frontend les calcule/génère lui-même
 * (voir InternalOrderFormScreen + utils/orderNumber.ts).
 */
export interface InternalOrderInput {
  order_num: string;
  client_id: number;
  client_name: string;
  type: 'online' | 'inStore';
  payment_method: PaymentMethod;
  status: OrderStatus;
  total_price: number;
  total_paid: number;
  remaining_price: number;
  description?: string;
  items: OrderItem[];
}

export const internalOrderService = {
  list: () => apiClient.get<InternalOrder[]>(ENDPOINTS.internalOrders).then(r => r.data),

  get: (id: number) => apiClient.get<InternalOrder>(ENDPOINTS.internalOrder(id)).then(r => r.data),

  create: (payload: InternalOrderInput) =>
    apiClient.post<InternalOrder>(ENDPOINTS.internalOrders, payload).then(r => r.data),

  update: (id: number, payload: Partial<InternalOrderInput>) =>
    apiClient.patch<InternalOrder>(ENDPOINTS.internalOrder(id), payload).then(r => r.data),

  remove: (id: number) => apiClient.delete(ENDPOINTS.internalOrder(id)),

  /**
   * Le backend recalcule automatiquement total_paid/remaining_price/status
   * de la commande à l'ajout d'un paiement (voir Payment.save() côté Django).
   */
  addPayment: (orderId: number, payload: {amount: number; payment_method: PaymentMethod; description?: string}) =>
    apiClient.post<Payment>(ENDPOINTS.internalOrderPayments(orderId), payload).then(r => r.data),

  getInvoicePdf: (orderId: number) =>
    apiClient.get(ENDPOINTS.internalOrderInvoice(orderId), {responseType: 'blob'}).then(r => r.data),

  sendInvoiceEmail: (orderId: number, email?: string) =>
    apiClient.post<{detail: string}>(ENDPOINTS.internalOrderInvoiceSend(orderId), {email}).then(r => r.data),
};
