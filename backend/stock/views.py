from django.db import transaction
from django.db.models import Sum, F
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response

from users.tenancy import CompanyQuerysetMixin, IsCompanyUser
from users.permissions_company import IsCompanyAdmin
from products.models import Product
from .models import Warehouse, StockLocation, StockBalance, StockMovement, InventorySession, InventoryLine, StockReturn
from .serializers import WarehouseSerializer, StockLocationSerializer, StockBalanceSerializer, StockMovementSerializer, InventorySerializer, InventoryCountSerializer, StockReturnSerializer
from .services import validate_inventory


class WarehouseViewSet(CompanyQuerysetMixin, viewsets.ModelViewSet):
    queryset = Warehouse.objects.all().order_by('name')
    serializer_class = WarehouseSerializer
    permission_classes = [IsCompanyUser]


class StockLocationViewSet(viewsets.ModelViewSet):
    serializer_class = StockLocationSerializer
    permission_classes = [IsCompanyUser]

    def get_queryset(self):
        return StockLocation.objects.filter(warehouse__company=self.request.user.company).order_by('warehouse__name', 'name')

    def perform_create(self, serializer):
        warehouse = serializer.validated_data['warehouse']
        if warehouse.company_id != self.request.user.company_id:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'warehouse': 'Entrepôt introuvable.'})
        serializer.save()


class StockBalanceViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = StockBalanceSerializer
    permission_classes = [IsCompanyUser]

    def get_queryset(self):
        queryset = StockBalance.objects.filter(company=self.request.user.company).select_related('product', 'location')
        product_id = self.request.query_params.get('product')
        location_id = self.request.query_params.get('location')
        if product_id:
            queryset = queryset.filter(product_id=product_id)
        if location_id:
            queryset = queryset.filter(location_id=location_id)
        return queryset.order_by('product__name', 'location__name')


class StockMovementViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = StockMovementSerializer
    permission_classes = [IsCompanyUser]

    def get_queryset(self):
        return StockMovement.objects.filter(company=self.request.user.company).select_related('product', 'created_by', 'from_location', 'to_location')


class InventoryViewSet(CompanyQuerysetMixin, viewsets.ModelViewSet):
    queryset = InventorySession.objects.all().select_related('warehouse').prefetch_related('lines')
    serializer_class = InventorySerializer
    permission_classes = [IsCompanyUser]

    @transaction.atomic
    def perform_create(self, serializer):
        warehouse = serializer.validated_data['warehouse']
        if warehouse.company_id != self.request.user.company_id:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'warehouse': 'Entrepôt introuvable.'})
        inventory = serializer.save(company=self.request.user.company, created_by=self.request.user, status=InventorySession.Status.COUNTING)
        balances = StockBalance.objects.filter(company=self.request.user.company, location__warehouse=warehouse).select_related('product', 'location')
        InventoryLine.objects.bulk_create([
            InventoryLine(inventory=inventory, product=balance.product, location=balance.location, expected_quantity=balance.quantity)
            for balance in balances
        ])

    @action(detail=True, methods=['post'], permission_classes=[IsCompanyAdmin])
    def validate(self, request, pk=None):
        inventory = self.get_object()
        try:
            validate_inventory(inventory=inventory, actor=request.user)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(self.get_serializer(inventory).data)

    @action(detail=True, methods=['patch'], url_path='lines/(?P<line_id>[^/.]+)')
    def count_line(self, request, pk=None, line_id=None):
        inventory = self.get_object()
        try:
            line = inventory.lines.get(pk=line_id)
        except InventoryLine.DoesNotExist:
            return Response({'detail': 'Ligne introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = InventoryCountSerializer(line, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class StockSummaryView(APIView):
    """
    GET /api/stock/summary/
    Fournit les indicateurs réels et véridiques du tableau de bord:
    - total_stock_units: Quantité physique totale en stock
    - total_stock_purchase_value: Valorisation au prix d'achat
    - total_stock_selling_value: Valeur marchande au prix de vente
    - total_products: Nombre total d'articles au catalogue
    - in_stock_count: Articles disponibles (> seuil)
    - low_stock_count: Articles en alerte (1 <= stock <= 5)
    - out_of_stock_count: Articles en rupture (stock <= 0)
    - movements_count: Nombre total de mouvements enregistrés
    """
    permission_classes = [IsCompanyUser]

    def get(self, request):
        company = request.user.company
        products = Product.objects.filter(company=company)

        total_units = 0
        total_purchase_val = 0.0
        total_selling_val = 0.0
        in_stock = 0
        low_stock = 0
        out_of_stock = 0

        for p in products:
            qty = p.stock or 0
            total_units += qty
            p_price = float(p.purchase_price) if p.purchase_price is not None else float(p.price or 0)
            s_price = float(p.promo_price) if (p.on_promo and p.promo_price is not None) else float(p.price or 0)

            if qty > 0:
                total_purchase_val += (qty * p_price)
                total_selling_val += (qty * s_price)

            threshold = p.min_stock_threshold if p.min_stock_threshold is not None else 5
            if qty <= 0:
                out_of_stock += 1
            elif qty <= threshold:
                low_stock += 1
            else:
                in_stock += 1

        movements_count = StockMovement.objects.filter(company=company).count()

        return Response({
            'total_stock_units': total_units,
            'total_stock_purchase_value': round(total_purchase_val, 2),
            'total_stock_selling_value': round(total_selling_val, 2),
            'total_products': products.count(),
            'in_stock_count': in_stock,
            'low_stock_count': low_stock,
            'out_of_stock_count': out_of_stock,
            'movements_count': movements_count,
        })


class StockReturnViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = StockReturnSerializer
    permission_classes = [IsCompanyUser]

    def get_queryset(self):
        queryset = StockReturn.objects.filter(company=self.request.user.company).select_related(
            'product', 'location', 'created_by', 'movement'
        )
        return_type = self.request.query_params.get('return_type')
        if return_type:
            queryset = queryset.filter(return_type=return_type)
        return queryset


class StockAlertsView(APIView):
    """
    GET /api/stock/alerts/
    Centre d'alertes réel de l'entreprise :
    - produits en rupture (stock <= 0)
    - produits sous seuil critique (1 <= stock <= 5)
    - commandes fournisseurs en attente / partiellement reçues
    - inventaires en cours non clôturés
    """
    permission_classes = [IsCompanyUser]

    def get(self, request):
        from externalOrders.models import ExternalOrder

        company = request.user.company
        out_of_stock = list(
            Product.objects.filter(company=company, stock__lte=0)
            .values('id', 'name', 'code', 'stock')
            .order_by('name')
        )
        low_stock = list(
            Product.objects.filter(company=company, stock__gt=0, stock__lte=F('min_stock_threshold'))
            .values('id', 'name', 'code', 'stock', 'min_stock_threshold')
            .order_by('stock', 'name')
        )
        pending_orders = list(
            ExternalOrder.objects.filter(company=company, status__in=['pending', 'processing'])
            .values('id', 'order_num', 'supplier_name', 'status', 'created_at')
            .order_by('-created_at')
        )
        open_inventories = list(
            InventorySession.objects.filter(company=company, status__in=['DRAFT', 'COUNTING'])
            .values('id', 'name', 'status', 'created_at')
            .order_by('-created_at')
        )

        total_alerts = len(out_of_stock) + len(low_stock) + len(pending_orders) + len(open_inventories)
        return Response({
            'total_alerts': total_alerts,
            'out_of_stock': out_of_stock,
            'low_stock': low_stock,
            'pending_external_orders': pending_orders,
            'open_inventories': open_inventories,
        })


class StockExportCsvView(APIView):
    """
    GET /api/stock/export-csv/
    Exporte le journal des mouvements de stock de l'entreprise au format CSV UTF-8.
    """
    permission_classes = [IsCompanyUser]

    def get(self, request):
        import csv
        from django.http import HttpResponse

        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = 'attachment; filename="mouvements_stock.csv"'
        response.write('\ufeff')  # BOM UTF-8 pour ouverture propre dans Excel

        writer = csv.writer(response, delimiter=';')
        writer.writerow([
            'ID', 'Date', 'Type', 'Produit', 'Code Produit',
            'Quantité', 'Source', 'Destination', 'Référence', 'Motif', 'Utilisateur',
        ])

        movements = StockMovement.objects.filter(company=request.user.company).select_related(
            'product', 'from_location', 'to_location', 'created_by'
        ).order_by('-created_at')[:1000]

        for m in movements:
            writer.writerow([
                m.id,
                m.created_at.strftime('%Y-%m-%d %H:%M:%S'),
                m.get_movement_type_display(),
                m.product.name,
                m.product.code,
                m.quantity,
                m.from_location.name if m.from_location else '',
                m.to_location.name if m.to_location else '',
                m.reference,
                m.reason,
                m.created_by.username if m.created_by else '',
            ])

        return response

