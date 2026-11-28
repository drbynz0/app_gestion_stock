from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    WarehouseViewSet,
    StockLocationViewSet,
    StockBalanceViewSet,
    StockMovementViewSet,
    InventoryViewSet,
    StockSummaryView,
    StockReturnViewSet,
    StockAlertsView,
    StockExportCsvView,
)

router = DefaultRouter()
router.register('warehouses', WarehouseViewSet, basename='warehouse')
router.register('locations', StockLocationViewSet, basename='stock-location')
router.register('balances', StockBalanceViewSet, basename='stock-balance')
router.register('movements', StockMovementViewSet, basename='stock-movement')
router.register('inventories', InventoryViewSet, basename='inventory')
router.register('returns', StockReturnViewSet, basename='stock-return')

urlpatterns = [
    path('summary/', StockSummaryView.as_view(), name='stock-summary'),
    path('alerts/', StockAlertsView.as_view(), name='stock-alerts'),
    path('export-csv/', StockExportCsvView.as_view(), name='stock-export-csv'),
    path('', include(router.urls)),
]
