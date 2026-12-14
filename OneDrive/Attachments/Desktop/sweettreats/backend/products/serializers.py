from rest_framework import serializers

from .models import Product


class ProductSerializer(serializers.ModelSerializer):
    imageUrl = serializers.CharField(source='image_url', max_length=500)
    seller_username = serializers.CharField(source='seller.username', read_only=True)

    class Meta:
        model = Product
        fields = (
            'id',
            'title',
            'brand',
            'weight',
            'is_eggless',
            'category',
            'price',
            'imageUrl',
            'rating',
            'total_reviews',
            'availability',
            'description',
            'is_premium',
            'seller',
            'seller_username',
        )
        read_only_fields = ('id', 'rating', 'total_reviews', 'seller', 'seller_username')

    def to_internal_value(self, data):
        if isinstance(data, dict) and 'imageUrl' not in data and 'image_url' in data:
            data = {**data, 'imageUrl': data['image_url']}
        return super().to_internal_value(data)
