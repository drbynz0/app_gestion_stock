from django.urls import path
from .views import ExternalOrderListCreateView, ExternalOrderDetailView, ExternalOrderReceiveView

urlpatterns = [
    path('', ExternalOrderListCreateView.as_view(), name='externalorder-list-create'),
    path('<int:pk>/', ExternalOrderDetailView.as_view(), name='externalorder-detail'),
    path('<int:pk>/receive/', ExternalOrderReceiveView.as_view(), name='externalorder-receive'),
]
