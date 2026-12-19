from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('users', '0009_company_public_profile')]

    operations = [
        migrations.AddField(
            model_name='company',
            name='country',
            field=models.CharField(
                blank=True,
                choices=[('KM', 'Comores'), ('FR', 'France'), ('MA', 'Maroc')],
                default='',
                max_length=2,
            ),
        ),
        migrations.AddField(
            model_name='company',
            name='city',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='company',
            name='region',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='company',
            name='island',
            field=models.CharField(blank=True, default='', max_length=100),
        ),
    ]
