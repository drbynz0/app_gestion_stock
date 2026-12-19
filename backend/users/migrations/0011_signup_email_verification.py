from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('users', '0010_company_location')]

    operations = [
        migrations.CreateModel(
            name='SignupEmailVerification',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('email', models.EmailField(max_length=254, unique=True)),
                ('verified_at', models.DateTimeField(auto_now=True)),
                ('expires_at', models.DateTimeField()),
            ],
        ),
    ]
