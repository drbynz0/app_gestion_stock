from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ('products', '0004_product_min_stock_threshold'),
        ('users', '0007_alter_user_user_type'),
    ]

    operations = [
        migrations.CreateModel(
            name='StorefrontEvent',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('event_type', models.CharField(choices=[('visit', 'Store visit'), ('product_view', 'Product view'), ('order_submitted', 'Order submitted')], max_length=24)),
                ('visitor_hash', models.CharField(db_index=True, max_length=64)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('company', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='storefront_events', to='users.company')),
                ('product', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='storefront_events', to='products.product')),
            ],
            options={'ordering': ['-created_at']},
        ),
        migrations.AddIndex(
            model_name='storefrontevent',
            index=models.Index(fields=['company', 'event_type', 'created_at'], name='store_event_company_type_idx'),
        ),
        migrations.AddIndex(
            model_name='storefrontevent',
            index=models.Index(fields=['company', 'product', 'event_type'], name='store_event_product_idx'),
        ),
    ]
