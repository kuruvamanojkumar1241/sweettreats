import django_filters

from .models import Product


class ProductFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(field_name='category', lookup_expr='exact')
    brand = django_filters.CharFilter(field_name='brand', lookup_expr='exact')
    rating = django_filters.NumberFilter(field_name='rating', lookup_expr='gte')
    is_premium = django_filters.BooleanFilter(field_name='is_premium')

    class Meta:
        model = Product
        fields = ['category', 'brand', 'rating', 'is_premium']
