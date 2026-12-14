from rest_framework import serializers

from .models import (
    OCCASION_CHOICES,
    OCCASION_NONE,
    PAYMENT_METHOD_CHOICES,
    Order,
    OrderItem,
)


class AddressSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=20)
    address = serializers.CharField(max_length=255)
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    pincode = serializers.CharField(max_length=20)


class CheckoutSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(choices=PAYMENT_METHOD_CHOICES)
    occasion = serializers.ChoiceField(choices=OCCASION_CHOICES, default=OCCASION_NONE)
    address = AddressSerializer()


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = (
            'id',
            'product',
            'product_title',
            'product_brand',
            'product_weight',
            'product_image_url',
            'price',
            'quantity',
            'status',
        )


class OrderListSerializer(serializers.ModelSerializer):
    item_count = serializers.SerializerMethodField()
    can_cancel = serializers.BooleanField(read_only=True)

    class Meta:
        model = Order
        fields = (
            'id',
            'order_number',
            'created_at',
            'status',
            'total_price',
            'item_count',
            'occasion',
            'payment_method',
            'is_paid',
            'can_cancel',
        )

    def get_item_count(self, obj):
        return sum(item.quantity for item in obj.items.all())


class OrderDetailSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    address = serializers.SerializerMethodField()
    can_cancel = serializers.BooleanField(read_only=True)

    class Meta:
        model = Order
        fields = (
            'id',
            'order_number',
            'created_at',
            'status',
            'total_price',
            'payment_method',
            'is_paid',
            'occasion',
            'can_cancel',
            'address',
            'items',
        )

    def get_address(self, obj):
        return {
            'full_name': obj.full_name,
            'phone': obj.phone,
            'address': obj.address,
            'city': obj.city,
            'state': obj.state,
            'pincode': obj.pincode,
        }
