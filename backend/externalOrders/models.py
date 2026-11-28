from django.conf import settings # type: ignore
from django.db import models # type: ignore
from users.models import Company

class ExternalOrder(models.Model):
    company = models.ForeignKey(Company, on_delete=models.PROTECT, related_name='external_orders', editable=False)
    ORDER_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('toPay', 'To Pay'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('card', 'Card'),
        ('virement', 'Virement'),
        ('cheque', 'Cheque'),
    ]

    order_num = models.CharField(max_length=100, unique=True)
    supplier_id = models.IntegerField(null=False, blank=True)
    supplier_name = models.CharField(max_length=255)
    date = models.DateTimeField(auto_now_add=True)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_paid = models.DecimalField(max_digits=10, decimal_places=2)
    remaining_price = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=ORDER_STATUS_CHOICES)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        db_table = 'externalorders_externalorder'

class OrderItem(models.Model):
    order = models.ForeignKey(ExternalOrder, related_name='external_items', on_delete=models.CASCADE)
    product = models.ForeignKey('products.Product', on_delete=models.SET_NULL, null=True, related_name='external_order_items')
    product_ref = models.CharField(max_length=255)
    product_name = models.CharField(max_length=255)
    product_image = models.URLField(blank=True, null=True)
    quantity = models.IntegerField()
    received_quantity = models.PositiveIntegerField(default=0)
    damaged_quantity = models.PositiveIntegerField(default=0)
    price = models.DecimalField(max_digits=10, decimal_places=2)

    @property
    def remaining_quantity(self):
        return max(0, self.quantity - self.received_quantity - self.damaged_quantity)

    class Meta:
        db_table = 'externalorders_orderitem'


class GoodsReceipt(models.Model):
    company = models.ForeignKey(Company, on_delete=models.PROTECT, related_name='goods_receipts')
    order = models.ForeignKey(ExternalOrder, related_name='receipts', on_delete=models.CASCADE)
    location = models.ForeignKey('stock.StockLocation', on_delete=models.PROTECT, null=True, blank=True)
    received_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='goods_receipts')
    notes = models.TextField(blank=True, default='')
    idempotency_key = models.CharField(max_length=100, null=True, blank=True, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'externalorders_goodsreceipt'
        ordering = ['-created_at']


class GoodsReceiptLine(models.Model):
    receipt = models.ForeignKey(GoodsReceipt, related_name='lines', on_delete=models.CASCADE)
    order_item = models.ForeignKey(OrderItem, related_name='receipt_lines', on_delete=models.CASCADE)
    accepted_quantity = models.PositiveIntegerField(default=0)
    damaged_quantity = models.PositiveIntegerField(default=0)
    notes = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        db_table = 'externalorders_goodsreceiptline'
