from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('internalOrders', '0003_order_storefront_contact')]

    operations = [
        migrations.AddField(
            model_name='internalorder',
            name='fulfillment_method',
            field=models.CharField(blank=True, choices=[('delivery', 'Livraison'), ('pickup', 'Retrait en boutique')], default='', max_length=16),
        ),
    ]
