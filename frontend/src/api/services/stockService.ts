import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';
import {
  Warehouse,
  StockLocation,
  StockBalance,
  StockMovement,
  StockMovementCreateInput,
  InventorySession,
  InventoryCreateInput,
  InventoryLine,
  StockReturn,
  StockReturnCreateInput,
} from '@app-types/models';

export interface StockSummary {
  total_stock_units: number;
  total_stock_purchase_value: number;
  total_stock_selling_value: number;
  total_products: number;
  in_stock_count: number;
  low_stock_count: number;
  out_of_stock_count: number;
  movements_count: number;
}

export interface StockAlertsResponse {
  total_alerts: number;
  out_of_stock: {id: number; name: string; code: string; stock: number}[];
  low_stock: {id: number; name: string; code: string; stock: number}[];
  pending_external_orders: {
    id: number;
    order_num: string;
    supplier_name: string;
    status: string;
    created_at: string;
  }[];
  open_inventories: {
    id: number;
    name: string;
    status: string;
    created_at: string;
  }[];
}

export const stockService = {
  // Synthèse & KPI
  getSummary: () => apiClient.get<StockSummary>(ENDPOINTS.stockSummary).then(r => r.data),
  getAlerts: () => apiClient.get<StockAlertsResponse>(ENDPOINTS.stockAlerts).then(r => r.data),
  exportMovementsCsv: () =>
    apiClient.get<string>(ENDPOINTS.stockExportCsv, {responseType: 'text' as any}).then(r => r.data),

  // Entrepôts
  listWarehouses: () => apiClient.get<Warehouse[]>(ENDPOINTS.warehouses).then(r => r.data),
  createWarehouse: (data: Partial<Warehouse>) =>
    apiClient.post<Warehouse>(ENDPOINTS.warehouses, data).then(r => r.data),

  // Emplacements
  listLocations: (warehouseId?: number) =>
    apiClient
      .get<StockLocation[]>(ENDPOINTS.stockLocations, {params: {warehouse: warehouseId}})
      .then(r => r.data),
  createLocation: (data: {warehouse: number; name: string; code: string}) =>
    apiClient.post<StockLocation>(ENDPOINTS.stockLocations, data).then(r => r.data),

  // Soldes / Stocks réels par emplacement
  listBalances: (params?: {product?: number; location?: number}) =>
    apiClient.get<StockBalance[]>(ENDPOINTS.stockBalances, {params}).then(r => r.data),

  // Mouvements de stock
  listMovements: () => apiClient.get<StockMovement[]>(ENDPOINTS.stockMovements).then(r => r.data),
  createMovement: (payload: StockMovementCreateInput) =>
    apiClient.post<StockMovement>(ENDPOINTS.stockMovements, payload).then(r => r.data),

  // Retours clients & fournisseurs
  listReturns: (returnType?: 'CUSTOMER' | 'SUPPLIER') =>
    apiClient
      .get<StockReturn[]>(ENDPOINTS.stockReturns, {
        params: returnType ? {return_type: returnType} : undefined,
      })
      .then(r => r.data),
  createReturn: (payload: StockReturnCreateInput) =>
    apiClient.post<StockReturn>(ENDPOINTS.stockReturns, payload).then(r => r.data),

  // Sessions d'inventaire
  listInventories: () =>
    apiClient.get<InventorySession[]>(ENDPOINTS.inventories).then(r => r.data),
  getInventory: (id: number) =>
    apiClient.get<InventorySession>(ENDPOINTS.inventory(id)).then(r => r.data),
  createInventory: (payload: InventoryCreateInput) =>
    apiClient.post<InventorySession>(ENDPOINTS.inventories, payload).then(r => r.data),
  countLine: (inventoryId: number, lineId: number, counted_quantity: number) =>
    apiClient
      .patch<InventoryLine>(ENDPOINTS.inventoryCountLine(inventoryId, lineId), {counted_quantity})
      .then(r => r.data),
  validateInventory: (inventoryId: number) =>
    apiClient.post<InventorySession>(ENDPOINTS.inventoryValidate(inventoryId)).then(r => r.data),
};
