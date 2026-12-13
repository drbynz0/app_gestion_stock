from django.db import models


class StorefrontEvent(models.Model):
    VISIT = 'visit'
    PRODUCT_VIEW = 'product_view'
    ORDER_SUBMITTED = 'order_submitted'
    EVENT_TYPES = [
        (VISIT, 'Store visit'),
        (PRODUCT_VIEW, 'Product view'),
        (ORDER_SUBMITTED, 'Order submitted'),
    ]

    company = models.ForeignKey('users.Company', on_delete=models.CASCADE, related_name='storefront_events')
    product = models.ForeignKey('products.Product', on_delete=models.SET_NULL, null=True, blank=True, related_name='storefront_events')
    event_type = models.CharField(max_length=24, choices=EVENT_TYPES)
    visitor_hash = models.CharField(max_length=64, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['company', 'event_type', 'created_at'], name='store_event_company_type_idx'),
            models.Index(fields=['company', 'product', 'event_type'], name='store_event_product_idx'),
        ]

    def __str__(self):
        return f'{self.event_type} - {self.company_id}'
