from rest_framework import serializers
from .models import Product, Category, ProductImage


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'description', 'created_at', 'updated_at']
        read_only_fields = ('created_at', 'updated_at')


class ProductImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'is_main']

    def get_image(self, obj):
        """Return the Supabase URL; fall back to legacy Django media records."""
        if obj.url:
            return obj.url
        return obj.image.url if obj.image else None


class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer()
    images = ProductImageSerializer(many=True, read_only=True)
    reserved_stock = serializers.SerializerMethodField()
    available_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'variants', 'variant_options', 'marque', 'code', 'category', 'stock',
            'reserved_stock', 'available_stock', 'min_stock_threshold',
            'available', 'storefront_visible', 'purchase_price', 'price', 'promo_price', 'description',
            'on_promo', 'images', 'created_at', 'updated_at',
        ]
        read_only_fields = ('created_at', 'updated_at', 'storefront_visible')

    def _get_reserved(self, obj):
        if hasattr(obj, '_cached_reserved'):
            return obj._cached_reserved
        from django.db.models import Sum
        from internalOrders.models import OrderItem as InternalOrderItem
        from delivery_notes.models import DeliveryNote

        delivered_order_nums = DeliveryNote.objects.filter(
            company=obj.company
        ).values_list('order_num', flat=True)

        reserved = (
            InternalOrderItem.objects.filter(
                order__company=obj.company,
                product=obj,
                order__status__in=['pending', 'processing', 'toPay'],
            )
            .exclude(order__order_num__in=delivered_order_nums)
            .aggregate(total=Sum('quantity'))['total']
            or 0
        )
        obj._cached_reserved = reserved
        return reserved

    def get_reserved_stock(self, obj):
        return self._get_reserved(obj)

    def get_available_stock(self, obj):
        return max(0, (obj.stock or 0) - self._get_reserved(obj))


class ProductCreateUpdateSerializer(serializers.ModelSerializer):
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.none(), source='category', write_only=True, required=True
    )
    variant_options = serializers.JSONField(required=False)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get('request')
        company = getattr(getattr(request, 'user', None), 'company', None)
        if company:
            self.fields['category_id'].queryset = Category.objects.filter(company=company)

    class Meta:
        model = Product
        fields = [
            'name', 'variants', 'variant_options', 'marque', 'code', 'category_id', 'stock', 'min_stock_threshold',
            'available', 'purchase_price', 'price', 'promo_price', 'description', 'on_promo',
        ]
        read_only_fields = ('category',)

    def validate_variant_options(self, value):
        import json
        if isinstance(value, str):
            try:
                value = json.loads(value)
            except ValueError:
                raise serializers.ValidationError("Format JSON invalide pour variant_options.")
        if value is None:
            return []
        if not isinstance(value, list):
            raise serializers.ValidationError("variant_options doit être une liste.")
        cleaned = []
        for entry in value:
            if not isinstance(entry, dict):
                continue
            name = str(entry.get('name') or '').strip()[:60]
            raw_values = entry.get('values') or []
            if not name or not isinstance(raw_values, list):
                continue
            vals = []
            seen_labels = set()
            for v in raw_values:
                if isinstance(v, str):
                    label = v.strip()[:60]
                    hex_code = None
                elif isinstance(v, dict):
                    label = str(v.get('label') or '').strip()[:60]
                    hex_code = str(v.get('hex') or '').strip()[:16] or None
                else:
                    continue
                if label and label.lower() not in seen_labels:
                    seen_labels.add(label.lower())
                    item = {'label': label}
                    if hex_code:
                        item['hex'] = hex_code
                    vals.append(item)
            if vals:
                cleaned.append({'name': name, 'values': vals})
        return cleaned

    def validate_category(self, category):
        request = self.context['request']
        company = getattr(request.user, 'company', None)
        if not company or category.company_id != company.id:
            raise serializers.ValidationError("Catégorie introuvable dans votre entreprise.")
        return category

    def create(self, validated_data):
        category = validated_data.pop('category')
        if 'variant_options' in validated_data:
            validated_data['variants'] = sum(len(v['values']) for v in validated_data['variant_options'])
        product = Product.objects.create(category=category, **validated_data)
        return product

    def update(self, instance, validated_data):
        if 'variant_options' in validated_data:
            validated_data['variants'] = sum(len(v['values']) for v in validated_data['variant_options'])
        return super().update(instance, validated_data)
