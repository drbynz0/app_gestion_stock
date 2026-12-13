from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('internalOrders', '0004_internalorder_fulfillment_method')]

    operations = [
        migrations.AddField(
            model_name='internalorder',
            name='customer_consent_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
