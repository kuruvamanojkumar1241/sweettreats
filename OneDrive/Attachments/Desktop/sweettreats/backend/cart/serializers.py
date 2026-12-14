from decimal import Decimal
from rest_framework import serializers

from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product_title = serializers.CharField(source='product.title', read_only=True)
    product_brand = serializers.CharField(source='product.brand', read_only=True)
    product_weight = serializers.CharField(source='product.weight', read_only=True)
    product_price = serializers.DecimalField(
        source='product.price',
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    product_image_url = serializers.CharField(source='product.image_url', read_only=True)
    product_is_eggless = serializers.BooleanField(source='product.is_eggless', read_only=True)

    class Meta:
        model = CartItem
        fields = (
            'id',
            'product',
            'product_title',
            'product_brand',
            'product_weight',
            'product_price',
            'product_image_url',
            'product_is_eggless',
            'quantity',
        )


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total_items = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ('id', 'items', 'total_items', 'total_price')

    def get_total_items(self, obj):
        return sum(item.quantity for item in obj.items.all())

    def get_total_price(self, obj):
        total = sum(
            (item.product.price * item.quantity for item in obj.items.all()),
            Decimal('0.00'),
        )
        return f'{total:.2f}'
