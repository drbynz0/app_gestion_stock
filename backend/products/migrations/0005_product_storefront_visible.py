from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('products', '0004_product_min_stock_threshold')]

    operations = [
        migrations.AddField(
            model_name='product',
            name='storefront_visible',
            field=models.BooleanField(default=False),
        ),
    ]
