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
            'id', 'name', 'variants', 'marque', 'code', 'category', 'stock',
            'reserved_stock', 'available_stock', 'min_stock_threshold',
            'available', 'purchase_price', 'price', 'promo_price', 'description',
            'on_promo', 'images', 'created_at', 'updated_at',
        ]
        read_only_fields = ('created_at', 'updated_at')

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
        queryset=Category.objects.all(), source='category', write_only=True, required=True
    )

    class Meta:
        model = Product
        fields = [
            'name', 'variants', 'marque', 'code', 'category_id', 'stock', 'min_stock_threshold',
            'available', 'purchase_price', 'price', 'promo_price', 'description', 'on_promo',
        ]
        read_only_fields = ('category',)

    def validate_category(self, category):
        request = self.context['request']
        company = getattr(request.user, 'company', None)
        if not company or category.company_id != company.id:
            raise serializers.ValidationError("Catégorie introuvable dans votre entreprise.")
        return category

    def create(self, validated_data):
        category = validated_data.pop('category')
        product = Product.objects.create(category=category, **validated_data)
        return product
