from externalOrders.models import ExternalOrder, OrderItem, GoodsReceipt, GoodsReceiptLine
from rest_framework import serializers # type: ignore


class OrderItemSerializer(serializers.ModelSerializer):
    remaining_quantity = serializers.IntegerField(read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id', 'product', 'product_ref', 'product_name', 'product_image',
            'quantity', 'received_quantity', 'damaged_quantity', 'remaining_quantity', 'price',
        ]
        read_only_fields = ['received_quantity', 'damaged_quantity', 'remaining_quantity']


class GoodsReceiptLineSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='order_item.product_name', read_only=True)
    product_ref = serializers.CharField(source='order_item.product_ref', read_only=True)

    class Meta:
        model = GoodsReceiptLine
        fields = ['id', 'order_item', 'product_name', 'product_ref', 'accepted_quantity', 'damaged_quantity', 'notes']


class GoodsReceiptSerializer(serializers.ModelSerializer):
    lines = GoodsReceiptLineSerializer(many=True, read_only=True)
    received_by_name = serializers.CharField(source='received_by.username', read_only=True)
    location_name = serializers.CharField(source='location.name', read_only=True)

    class Meta:
        model = GoodsReceipt
        fields = ['id', 'order', 'location', 'location_name', 'received_by_name', 'notes', 'lines', 'created_at']


class ExternalOrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, source='external_items')
    receipts = GoodsReceiptSerializer(many=True, read_only=True)

    class Meta:
        model = ExternalOrder
        fields = [
            'id', 'order_num', 'supplier_id', 'supplier_name', 'date',
            'payment_method', 'total_price', 'total_paid', 'remaining_price',
            'status', 'description', 'items', 'receipts', 'created_at', 'updated_at',
        ]

    def create(self, validated_data):
        if 'company' not in validated_data and 'request' in self.context:
            validated_data['company'] = self.context['request'].user.company
        items_data = validated_data.pop('external_items')
        order = ExternalOrder.objects.create(**validated_data)
        for item_data in items_data:
            OrderItem.objects.create(order=order, **item_data)
        return order

    def update(self, instance, validated_data):
        items_data = validated_data.pop('external_items', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if items_data is not None:
            instance.external_items.all().delete()
            for item_data in items_data:
                OrderItem.objects.create(order=instance, **item_data)

        return instance
