import re

from rest_framework import serializers
from products.models import Product
from users.models import Company


class PublicStoreSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Company
        fields = [
            'name', 'slug', 'logo_uri', 'primary_color', 'currency',
            'country', 'city', 'region', 'island',
            'storefront_description', 'sector', 'contact_phone', 'contact_email',
            'address', 'website', 'product_count',
        ]


class PublicStoreProductSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source='category.name', read_only=True)
    category_id = serializers.IntegerField(read_only=True)
    images = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'marque', 'code', 'category', 'category_id',
            'price', 'promo_price', 'on_promo', 'description', 'images', 'in_stock', 'variant_options',
        ]

    def get_images(self, obj):
        request = self.context.get('request')
        result = []
        for image in obj.images.all():
            url = image.url or (image.image.url if image.image else None)
            if url and request and url.startswith('/'):
                url = request.build_absolute_uri(url)
            if url:
                result.append({'url': url, 'is_main': image.is_main})
        return result

    def get_in_stock(self, obj):
        if not obj.available or obj.stock <= 0:
            return False
        if hasattr(obj, '_reserved_quantity'):
            return obj.stock - obj._reserved_quantity > 0
        from django.db.models import Sum
        from internalOrders.models import OrderItem
        from delivery_notes.models import DeliveryNote

        delivered_order_nums = DeliveryNote.objects.filter(company=obj.company).values_list('order_num', flat=True)
        reserved = OrderItem.objects.filter(
            order__company=obj.company,
            product=obj,
            order__status__in=['pending', 'processing', 'toPay'],
        ).exclude(order__order_num__in=delivered_order_nums).aggregate(total=Sum('quantity'))['total'] or 0
        return obj.stock - reserved > 0


class StorefrontManageProductSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source='category.name', read_only=True)
    image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ['id', 'name', 'marque', 'code', 'category', 'stock', 'available', 'storefront_visible', 'image']

    def get_image(self, obj):
        image = next((item for item in obj.images.all() if item.is_main), None)
        if image is None:
            image = next(iter(obj.images.all()), None)
        if image is None:
            return None
        url = image.url or (image.image.url if image.image else None)
        request = self.context.get('request')
        if url and url.startswith('/') and request:
            return request.build_absolute_uri(url)
        return url


class PublicOrderLineSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=99)


class PublicOrderSerializer(serializers.Serializer):
    visitor_id = serializers.UUIDField(required=False)
    customer_name = serializers.CharField(max_length=255, min_length=2, trim_whitespace=True)
    phone = serializers.CharField(max_length=30, trim_whitespace=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    fulfillment_method = serializers.ChoiceField(choices=['delivery', 'pickup'])
    accept_terms = serializers.BooleanField(write_only=True, required=True)
    address = serializers.CharField(max_length=600, required=False, allow_blank=True, trim_whitespace=True)
    note = serializers.CharField(max_length=1000, required=False, allow_blank=True, trim_whitespace=True)
    items = PublicOrderLineSerializer(many=True, allow_empty=False)

    def validate_items(self, items):
        if len(items) > 30:
            raise serializers.ValidationError('Une commande ne peut pas contenir plus de 30 produits différents.')
        product_ids = [item['product_id'] for item in items]
        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError('Chaque produit doit apparaître une seule fois dans la commande.')
        return items

    def validate(self, attrs):
        phone_digits = re.sub(r'\D', '', attrs['phone'])
        if len(phone_digits) < 6:
            raise serializers.ValidationError({'phone': 'Saisissez un numéro de téléphone valide.'})
        if not attrs['accept_terms']:
            raise serializers.ValidationError({'accept_terms': 'Vous devez accepter les conditions de commande.'})
        if attrs['fulfillment_method'] == 'delivery' and not attrs.get('address', '').strip():
            raise serializers.ValidationError({'address': 'Une adresse est requise pour une livraison.'})
        return attrs


class StorefrontEventSerializer(serializers.Serializer):
    event_type = serializers.ChoiceField(choices=['visit', 'product_view'])
    visitor_id = serializers.UUIDField()
    product_id = serializers.IntegerField(min_value=1, required=False)

    def validate(self, attrs):
        if attrs['event_type'] == 'product_view' and not attrs.get('product_id'):
            raise serializers.ValidationError({'product_id': 'Ce champ est requis pour consulter un produit.'})
        return attrs
