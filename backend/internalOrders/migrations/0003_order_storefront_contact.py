from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('internalOrders', '0002_internalorder_company')]

    operations = [
        migrations.AddField(model_name='internalorder', name='client_email', field=models.EmailField(blank=True, default='', max_length=254)),
        migrations.AddField(model_name='internalorder', name='client_phone', field=models.CharField(blank=True, default='', max_length=30)),
        migrations.AddField(model_name='internalorder', name='shipping_address', field=models.TextField(blank=True, default='')),
        migrations.AddField(model_name='internalorder', name='source', field=models.CharField(choices=[('mobile', 'Mobile app'), ('storefront', 'Client website')], default='mobile', max_length=20)),
    ]
