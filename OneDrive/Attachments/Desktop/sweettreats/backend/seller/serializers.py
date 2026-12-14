from rest_framework import serializers

from orders.models import STATUS_DELIVERED, STATUS_PLACED, STATUS_SHIPPED, OrderItem
from products.models import Product


class SellerProductSerializer(serializers.ModelSerializer):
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
            'image_url',
            'rating',
            'total_reviews',
            'availability',
            'is_premium',
        )


NEXT_STATUS_MAP = {
    STATUS_PLACED: STATUS_SHIPPED,
    STATUS_SHIPPED: STATUS_DELIVERED,
}


class SellerOrderItemSerializer(serializers.ModelSerializer):
    order_id = serializers.IntegerField(source='order.id', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    created_at = serializers.DateTimeField(source='order.created_at', read_only=True)
    customer_name = serializers.CharField(source='order.full_name', read_only=True)
    occasion = serializers.CharField(source='order.occasion', read_only=True)
    amount = serializers.SerializerMethodField()
    next_status = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            'id',
            'order_id',
            'order_number',
            'created_at',
            'customer_name',
            'occasion',
            'product_title',
            'product_brand',
            'product_weight',
            'product_image_url',
            'price',
            'quantity',
            'amount',
            'status',
            'next_status',
        )

    def get_amount(self, obj):
        return f'{obj.price * obj.quantity:.2f}'

    def get_next_status(self, obj):
        return NEXT_STATUS_MAP.get(obj.status)
