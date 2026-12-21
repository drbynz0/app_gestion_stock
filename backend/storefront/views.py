import hashlib
import hmac
import uuid
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import Case, Count, DecimalField, F, Q, Sum, Value, When
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from delivery_notes.models import DeliveryNote
from historical.utils import log_activity
from internalOrders.models import InternalOrder, OrderItem
from products.models import Product
from users.models import Company
from users.permissions_company import IsCompanyPrimaryAdmin

from .models import StorefrontEvent
from .serializers import (
    PublicOrderSerializer,
    PublicStoreProductSerializer,
    PublicStoreSerializer,
    StorefrontManageProductSerializer,
    StorefrontEventSerializer,
)
from .throttles import StorefrontOrderThrottle, StorefrontThrottle


def _published_company(slug):
    return get_object_or_404(Company, slug=slug, is_active=True, storefront_enabled=True)


def _visitor_hash(company_id, visitor_id):
    message = f'storefront:{company_id}:{visitor_id}'.encode('utf-8')
    return hmac.new(settings.SECRET_KEY.encode('utf-8'), message, hashlib.sha256).hexdigest()


class PublicStorePagination(PageNumberPagination):
    page_size = 24
    page_size_query_param = 'page_size'
    max_page_size = 48


class PublicStoreListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [StorefrontThrottle]
    serializer_class = PublicStoreSerializer
    pagination_class = PublicStorePagination

    def get_queryset(self):
        queryset = Company.objects.filter(is_active=True, storefront_enabled=True).annotate(
            product_count=Count('products', filter=Q(products__available=True, products__storefront_visible=True), distinct=True),
        )
        search = str(self.request.query_params.get('q', '')).strip()[:100]
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(storefront_description__icontains=search))
        return queryset.order_by('name', 'pk')


class PublicStoreDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [StorefrontThrottle]
    serializer_class = PublicStoreSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return Company.objects.filter(is_active=True, storefront_enabled=True).annotate(
            product_count=Count('products', filter=Q(products__available=True, products__storefront_visible=True), distinct=True),
        )


class PublicStoreProductPagination(PageNumberPagination):
    page_size = 24
    page_size_query_param = 'page_size'
    max_page_size = 48


class PublicStoreProductListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [StorefrontThrottle]
    serializer_class = PublicStoreProductSerializer
    pagination_class = PublicStoreProductPagination

    def get_queryset(self):
        company = _published_company(self.kwargs['slug'])
        delivered_order_nums = DeliveryNote.objects.filter(company=company).values_list('order_num', flat=True)
        reserved_filter = Q(
            orderitem__order__company=company,
            orderitem__order__status__in=['pending', 'processing', 'toPay'],
        ) & ~Q(orderitem__order__order_num__in=delivered_order_nums)
        queryset = Product.objects.filter(company=company, available=True, storefront_visible=True).annotate(
            _reserved_quantity=Coalesce(Sum('orderitem__quantity', filter=reserved_filter), Value(0)),
        ).select_related('category').prefetch_related('images')
        search = str(self.request.query_params.get('q', '')).strip()[:100]
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(marque__icontains=search) | Q(code__icontains=search))
        category_id = self.request.query_params.get('category')
        if category_id:
            try:
                category_id = int(category_id)
            except (TypeError, ValueError):
                raise ValidationError({'category': 'Identifiant de catégorie invalide.'})
            queryset = queryset.filter(category_id=category_id, category__company=company)

        variant_name = str(self.request.query_params.get('variant_name', '')).strip()[:60]
        variant_value = str(self.request.query_params.get('variant_value', '')).strip()[:60]
        if variant_name and variant_value:
            queryset = queryset.filter(
                variant_options__contains=[{'name': variant_name, 'values': [{'label': variant_value}]}]
            )
        elif variant_name:
            queryset = queryset.filter(variant_options__contains=[{'name': variant_name}])

        sort = self.request.query_params.get('sort', 'featured')
        if sort == 'price_asc' or sort == 'price_desc':
            queryset = queryset.annotate(
                _storefront_price=Case(
                    When(on_promo=True, promo_price__gt=0, then=F('promo_price')),
                    default=F('price'),
                    output_field=DecimalField(max_digits=10, decimal_places=2),
                ),
            ).order_by('_storefront_price' if sort == 'price_asc' else '-_storefront_price', 'name', 'pk')
        elif sort == 'name':
            queryset = queryset.order_by('name', 'pk')
        elif sort == 'featured':
            queryset = queryset.order_by('-on_promo', 'name', 'pk')
        else:
            raise ValidationError({'sort': 'Tri de produits invalide.'})
        return queryset


class PublicStoreCategoryListView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [StorefrontThrottle]

    def get(self, request, slug):
        company = _published_company(slug)
        categories = (
            Product.objects.filter(company=company, available=True, storefront_visible=True)
            .values('category_id', 'category__name')
            .annotate(product_count=Count('id'))
            .order_by('category__name', 'category_id')[:100]
        )
        return Response([
            {'id': item['category_id'], 'name': item['category__name'], 'product_count': item['product_count']}
            for item in categories
        ])


class PublicStoreVariantListView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [StorefrontThrottle]

    def get(self, request, slug):
        company = _published_company(slug)
        raw_lists = Product.objects.filter(
            company=company, available=True, storefront_visible=True
        ).values_list('variant_options', flat=True)

        grouped = {}
        for options in raw_lists:
            if not isinstance(options, list):
                continue
            for entry in options:
                if not isinstance(entry, dict):
                    continue
                v_name = str(entry.get('name') or '').strip()
                if not v_name:
                    continue
                bucket = grouped.setdefault(v_name, {})
                for val in (entry.get('values') or []):
                    if isinstance(val, dict):
                        label = str(val.get('label') or '').strip()
                        hex_code = val.get('hex')
                    elif isinstance(val, str):
                        label = val.strip()
                        hex_code = None
                    else:
                        continue
                    if label and label not in bucket:
                        bucket[label] = {'label': label, **({'hex': hex_code} if hex_code else {})}

        return Response([
            {'name': name, 'values': list(values_map.values())}
            for name, values_map in sorted(grouped.items())
        ])


class StorefrontEventView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [StorefrontThrottle]

    def post(self, request, slug):
        company = _published_company(slug)
        serializer = StorefrontEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product = None
        if data['event_type'] == StorefrontEvent.PRODUCT_VIEW:
            product = get_object_or_404(Product, pk=data['product_id'], company=company, available=True, storefront_visible=True)
        StorefrontEvent.objects.create(
            company=company,
            product=product,
            event_type=data['event_type'],
            visitor_hash=_visitor_hash(company.pk, data['visitor_id']),
        )
        return Response(status=status.HTTP_202_ACCEPTED)


class StorefrontOrderView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [StorefrontOrderThrottle]

    @transaction.atomic
    def post(self, request, slug):
        company = _published_company(slug)
        serializer = PublicOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        order_lines = data['items']
        product_ids = sorted(line['product_id'] for line in order_lines)
        products = {
            product.pk: product
            for product in Product.objects.select_for_update()
            .filter(company=company, available=True, storefront_visible=True, pk__in=product_ids)
            .order_by('pk')
        }
        if len(products) != len(product_ids):
            raise ValidationError({'items': 'Un ou plusieurs produits ne sont plus disponibles dans cette boutique.'})

        delivered_order_nums = DeliveryNote.objects.filter(company=company).values_list('order_num', flat=True)
        reserved_by_product = dict(
            OrderItem.objects.filter(
                order__company=company,
                product_id__in=product_ids,
                order__status__in=['pending', 'processing', 'toPay'],
            ).exclude(order__order_num__in=delivered_order_nums)
            .values('product_id')
            .annotate(total=Sum('quantity'))
            .values_list('product_id', 'total')
        )

        prepared_items = []
        total = Decimal('0.00')
        for line in order_lines:
            product = products[line['product_id']]
            reserved = reserved_by_product.get(product.pk, 0) or 0
            available_quantity = max(0, product.stock - reserved)
            if not product.available or line['quantity'] > available_quantity:
                raise ValidationError({
                    'items': f"Stock insuffisant pour {product.name}. Quantité disponible : {available_quantity}.",
                })
            price = product.promo_price if product.on_promo and product.promo_price is not None and product.promo_price > 0 else product.price
            line_total = price * line['quantity']
            total += line_total
            prepared_items.append((product, line['quantity'], price))

        if total <= 0 or total > Decimal('99999999.99'):
            raise ValidationError({'items': 'Le montant total de la commande est invalide.'})

        order = InternalOrder.objects.create(
            company=company,
            order_num=f"WEB-{timezone.now():%y%m%d}-{uuid.uuid4().hex[:8].upper()}",
            client_id=0,
            client_name=data['customer_name'],
            client_email=data.get('email', ''),
            client_phone=data['phone'],
            shipping_address=data.get('address', ''),
            fulfillment_method=data['fulfillment_method'],
            customer_consent_at=timezone.now(),
            source='storefront',
            type='online',
            payment_method='cash',
            total_price=total,
            total_paid=Decimal('0.00'),
            remaining_price=total,
            status='pending',
            description=data.get('note', ''),
        )
        for product, quantity, price in prepared_items:
            image = product.images.filter(is_main=True).first() or product.images.first()
            image_url = (image.url or (image.image.url if image.image else '')) if image else ''
            if len(image_url) > 200:
                image_url = ''
            OrderItem.objects.create(
                order=order,
                product=product,
                product_ref=product.code,
                product_name=product.name,
                product_image=image_url or None,
                quantity=quantity,
                price=price,
            )

        log_activity(company, f"Nouvelle commande en ligne : #{order.order_num} - {order.client_name}", 'web')
        return Response({
            'order_number': order.order_num,
            'status': order.status,
            'total': str(total),
            'currency': company.currency,
            'message': 'Votre commande a bien été transmise à la boutique.',
        }, status=status.HTTP_201_CREATED)


class StorefrontManagementView(APIView):
    permission_classes = [IsCompanyPrimaryAdmin]

    def _company(self, request):
        return request.user.company

    def _response(self, company):
        base_url = getattr(settings, 'STOREFRONT_PUBLIC_URL', '').rstrip('/')
        public_url = f'{base_url}/?shop={company.slug}' if base_url else ''
        return {
            'enabled': company.storefront_enabled,
            'slug': company.slug,
            'public_url': public_url,
            'description': company.storefront_description,
            'company_name': company.name,
            'country': company.country,
            'city': company.city,
            'region': company.region,
            'island': company.island,
            'logo_uri': company.logo_uri,
            'primary_color': company.primary_color,
            'currency': company.currency,
            'sector': company.sector,
            'contact_phone': company.contact_phone,
            'contact_email': company.contact_email,
            'address': company.address,
            'website': company.website,
        }

    def get(self, request):
        return Response(self._response(self._company(request)))

    def patch(self, request):
        company = self._company(request)
        fields = []
        if 'enabled' in request.data:
            enabled = request.data.get('enabled')
            if not isinstance(enabled, bool):
                raise ValidationError({'enabled': 'Cette valeur doit être vraie ou fausse.'})
            company.storefront_enabled = enabled
            fields.append('storefront_enabled')
        if 'description' in request.data:
            description = str(request.data.get('description') or '').strip()
            if len(description) > 500:
                raise ValidationError({'description': 'La description ne peut pas dépasser 500 caractères.'})
            company.storefront_description = description
            fields.append('storefront_description')
        if not fields:
            raise ValidationError({'detail': 'Aucun paramètre de boutique à mettre à jour.'})
        company.save(update_fields=[*fields, 'updated_at'])
        return Response(self._response(company))


class StorefrontManageProductPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 100


class StorefrontManageProductListView(generics.ListAPIView):
    permission_classes = [IsCompanyPrimaryAdmin]
    serializer_class = StorefrontManageProductSerializer
    pagination_class = StorefrontManageProductPagination

    def get_queryset(self):
        company = self.request.user.company
        queryset = Product.objects.filter(company=company).select_related('category').prefetch_related('images')
        search = str(self.request.query_params.get('q', '')).strip()[:100]
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(marque__icontains=search)
                | Q(code__icontains=search)
                | Q(category__name__icontains=search)
            )
        return queryset.order_by('name', 'pk')


class StorefrontManageProductVisibilityView(APIView):
    permission_classes = [IsCompanyPrimaryAdmin]

    @transaction.atomic
    def patch(self, request, product_id):
        visible = request.data.get('visible')
        if not isinstance(visible, bool):
            raise ValidationError({'visible': 'Cette valeur doit être vraie ou fausse.'})
        product = get_object_or_404(
            Product.objects.select_for_update(), pk=product_id, company=request.user.company,
        )
        if visible and not product.available:
            raise ValidationError({'visible': 'Réactivez d’abord ce produit dans le catalogue avant de le publier.'})
        update_fields = []
        if product.storefront_visible != visible:
            product.storefront_visible = visible
            update_fields.append('storefront_visible')
        if update_fields:
            product.save(update_fields=[*update_fields, 'updated_at'])
            log_activity(
                request.user.company,
                f"Produit {'publié sur' if visible else 'retiré de'} la boutique en ligne : {product.name}",
                'web',
            )
        return Response(StorefrontManageProductSerializer(product, context={'request': request}).data)


class StorefrontAnalyticsView(APIView):
    permission_classes = [IsCompanyPrimaryAdmin]

    def get(self, request):
        try:
            days = int(request.query_params.get('days', 30))
        except (TypeError, ValueError):
            days = 30
        if days not in (7, 30, 90):
            raise ValidationError({'days': 'Choisissez 7, 30 ou 90 jours.'})

        company = request.user.company
        since = timezone.now() - timedelta(days=days)
        events = StorefrontEvent.objects.filter(company=company, created_at__gte=since)
        visits = events.filter(event_type=StorefrontEvent.VISIT)
        product_views = events.filter(event_type=StorefrontEvent.PRODUCT_VIEW)
        orders = InternalOrder.objects.filter(company=company, source='storefront', created_at__gte=since)
        top_products = list(
            product_views.filter(product__isnull=False)
            .values('product_id', 'product__name')
            .annotate(views=Count('id'))
            .order_by('-views', 'product__name')[:8]
        )
        daily = list(
            events.values('created_at__date')
            .annotate(visits=Count('id', filter=Q(event_type=StorefrontEvent.VISIT)),
                      product_views=Count('id', filter=Q(event_type=StorefrontEvent.PRODUCT_VIEW)))
            .order_by('created_at__date')
        )
        daily_by_date = {
            item['created_at__date']: {
                'created_at__date': item['created_at__date'],
                'visits': item['visits'],
                'product_views': item['product_views'],
                'orders': 0,
            }
            for item in daily
        }
        for item in orders.values('created_at__date').annotate(count=Count('id')):
            day = daily_by_date.setdefault(item['created_at__date'], {
                'created_at__date': item['created_at__date'], 'visits': 0, 'product_views': 0, 'orders': 0,
            })
            day['orders'] = item['count']
        return Response({
            'days': days,
            'visitors': visits.values('visitor_hash').distinct().count(),
            'visits': visits.count(),
            'product_views': product_views.count(),
            'orders': orders.count(),
            'top_products': top_products,
            'daily': [daily_by_date[key] for key in sorted(daily_by_date)],
        })
