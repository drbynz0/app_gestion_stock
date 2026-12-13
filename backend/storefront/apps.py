from django.apps import AppConfig


def _allow_storefront_cors(sender, request, **kwargs):
    """Autorise les requêtes CORS publiques sur les routes de la vitrine (/api/storefront/shops/...)."""
    return request.path.startswith('/api/storefront/shops/')


class StorefrontConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'storefront'

    def ready(self):
        from corsheaders.signals import check_request_enabled

        check_request_enabled.connect(_allow_storefront_cors, weak=False)
