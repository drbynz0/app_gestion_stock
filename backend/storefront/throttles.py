from rest_framework.throttling import AnonRateThrottle


class StorefrontThrottle(AnonRateThrottle):
    scope = 'storefront'


class StorefrontOrderThrottle(AnonRateThrottle):
    scope = 'storefront_order'
