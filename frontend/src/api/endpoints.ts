/**
 * Toutes les routes de l'API, centralisées ici pour éviter les chaînes
 * de caractères éparpillées dans le code.
 *
 * IMPORTANT — vérifié ligne à ligne contre le code source du backend
 * (api/urls.py + urls.py de chaque app Django). Le style des
 * endpoints n'est PAS uniforme (certaines apps utilisent des routes
 * "actions" comme /products/create/, d'autres un DefaultRouter DRF
 * classique) : c'est le reflet fidèle du backend, pas un choix du
 * frontend. Si le backend évolue, mettre à jour ce fichier en premier.
 */
export const ENDPOINTS = {
  // Auth (users app) — préfixe /api/
  loginApp: '/login-app/', // ObtainAuthToken standard -> { token }
  companyRegister: '/companies/register/', // B2B SaaS onboarding -> { token, user, company, warehouse }
  companySettings: '/company/settings/',
  storefrontManage: '/storefront/manage/',
  storefrontAnalytics: '/storefront/manage/analytics/',
  companyDelete: '/company/settings/',
  securitySendCode: '/security/send-code/',
  securityVerifyCode: '/security/verify-code/',
  security2FAVerify: '/security/2fa/verify/',
  security2FAToggle: '/security/2fa/toggle/',
  profile: '/profile/', // GET = "me", PUT/PATCH = mise à jour du profil courant
  sellers: '/sellers/', // GET liste (admin, is_staff=False uniquement)
  sellerCreate: '/sellers/create/', // POST (admin)
  sellerUpdate: (id: number) => `/sellers/update/${id}/`, // PUT/PATCH (admin) — accepte { privileges: {...} }
  sellerDelete: (id: number) => `/sellers/delete/${id}/`, // DELETE (admin)

  // Stock, Warehouses & Inventories — préfixe /api/stock/
  warehouses: '/stock/warehouses/',
  warehouse: (id: number) => `/stock/warehouses/${id}/`,
  stockLocations: '/stock/locations/',
  stockBalances: '/stock/balances/',
  stockMovements: '/stock/movements/',
  stockReturns: '/stock/returns/',
  stockSummary: '/stock/summary/',
  stockAlerts: '/stock/alerts/',
  stockExportCsv: '/stock/export-csv/',
  inventories: '/stock/inventories/',
  inventory: (id: number) => `/stock/inventories/${id}/`,
  inventoryCountLine: (inventoryId: number, lineId: number) =>
    `/stock/inventories/${inventoryId}/lines/${lineId}/`,
  inventoryValidate: (inventoryId: number) => `/stock/inventories/${inventoryId}/validate/`,


  // Reset password (reset_password app) — préfixe /api/
  requestResetCode: '/password_reset/', // POST { email, username }
  verifyResetCode: '/password_reset/verify/', // POST { email, code }
  confirmResetPassword: '/password_reset/save/', // POST { email, new_password }
  changePassword: '/password_change/', // POST { current_password, new_password } (connecté)

  // Products (products app) — préfixe /api/
  productList: '/products/list/',
  productDetail: (id: number) => `/products/details/${id}/`,
  productCreate: '/products/create/',
  productUpdate: (id: number) => `/products/update/${id}/`,
  productDelete: (id: number) => `/products/delete/${id}/`,
  productSearch: '/products/search/', // ?name=...&category=...

  categoryList: '/categories/list/',
  categoryDetail: (id: number) => `/categories/detail/${id}/`,
  categoryCreate: '/categories/create/',
  categoryUpdate: (id: number) => `/categories/update/${id}/`,
  categoryDelete: (id: number) => `/categories/delete/${id}/`,

  // Internal orders (ventes clients) — préfixe /api/internal-orders/
  internalOrders: '/internal-orders/',
  internalOrder: (id: number) => `/internal-orders/${id}/`,
  internalOrderPayments: (orderId: number) => `/internal-orders/${orderId}/payments/`,
  internalOrderPayment: (orderId: number, paymentId: number) =>
    `/internal-orders/${orderId}/payments/${paymentId}/`,
  internalOrderInvoice: (id: number) => `/internal-orders/${id}/invoice/`,
  internalOrderInvoiceSend: (id: number) => `/internal-orders/${id}/invoice/send/`,

  // External orders (achats fournisseurs) — préfixe /api/external-orders/
  externalOrders: '/external-orders/',
  externalOrder: (id: number) => `/external-orders/${id}/`,
  externalOrderReceive: (id: number) => `/external-orders/${id}/receive/`,

  // Customers (customers app) — préfixe /api/
  customerList: '/customers/list/', // GET liste + POST création
  customerDetail: (id: number) => `/customers/${id}/`, // GET/PUT/PATCH/DELETE

  // Suppliers (suppliers app, DRF router) — préfixe /api/
  suppliers: '/suppliers/',
  supplier: (id: number) => `/suppliers/${id}/`,

  // Factures (factures app, DRF router imbriqué) — préfixe /api/factures/
  facturesClient: '/factures/clients/',
  factureClient: (id: number) => `/factures/clients/${id}/`,
  facturesFournisseur: '/factures/fournisseurs/',
  factureFournisseur: (id: number) => `/factures/fournisseurs/${id}/`,

  // Discounts (discounts app, DRF router) — préfixe /api/
  discounts: '/discounts/',
  discount: (id: number) => `/discounts/${id}/`,

  // Delivery notes (delivery_notes app, DRF router) — préfixe /api/
  deliveryNotes: '/delivery-notes/',
  deliveryNote: (id: number) => `/delivery-notes/${id}/`,

  // Historical (historical app, DRF router) — préfixe /api/
  historical: '/historical/',
  historicalDetail: (id: number) => `/historical/${id}/`,

  // Activities (activities app, DRF router) — préfixe /api/
  // Journal d'activité alternatif au module "historical" ; non branché
  // par défaut dans ce frontend (redondant avec /historical/), mais
  // disponible si le backend le distingue dans votre déploiement.
  activities: '/activites/',

  // Watched / Favoris — préfixe /api/
  watchedList: '/watched/',
  watchedToggle: '/watched/toggle/',

  // AI Assistant (assistant app) — préfixe /api/
  assistantChat: '/assistant/chat/',
} as const;
