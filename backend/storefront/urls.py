from django.urls import path

from .views import (
    PublicStoreDetailView,
    PublicStoreCategoryListView,
    PublicStoreListView,
    PublicStoreProductListView,
    PublicStoreVariantListView,
    StorefrontAnalyticsView,
    StorefrontEventView,
    StorefrontManageProductListView,
    StorefrontManageProductVisibilityView,
    StorefrontManagementView,
    StorefrontOrderView,
)


urlpatterns = [
    path('shops/', PublicStoreListView.as_view(), name='storefront-shops'),
    path('shops/<slug:slug>/', PublicStoreDetailView.as_view(), name='storefront-shop'),
    path('shops/<slug:slug>/categories/', PublicStoreCategoryListView.as_view(), name='storefront-categories'),
    path('shops/<slug:slug>/variants/', PublicStoreVariantListView.as_view(), name='storefront-variants'),
    path('shops/<slug:slug>/products/', PublicStoreProductListView.as_view(), name='storefront-products'),
    path('shops/<slug:slug>/events/', StorefrontEventView.as_view(), name='storefront-events'),
    path('shops/<slug:slug>/orders/', StorefrontOrderView.as_view(), name='storefront-orders'),
    path('manage/', StorefrontManagementView.as_view(), name='storefront-manage'),
    path('manage/products/', StorefrontManageProductListView.as_view(), name='storefront-manage-products'),
    path('manage/products/<int:product_id>/', StorefrontManageProductVisibilityView.as_view(), name='storefront-manage-product-visibility'),
    path('manage/analytics/', StorefrontAnalyticsView.as_view(), name='storefront-analytics'),
]
