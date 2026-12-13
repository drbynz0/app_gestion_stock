from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('users', '0007_alter_user_user_type')]

    operations = [
        migrations.AddField(
            model_name='company',
            name='storefront_enabled',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='company',
            name='storefront_description',
            field=models.TextField(blank=True, default=''),
        ),
    ]
