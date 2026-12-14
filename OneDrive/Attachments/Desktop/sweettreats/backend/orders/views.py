from decimal import Decimal
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from cart.views import get_user_cart

from .models import PAYMENT_CARD, STATUS_CANCELLED, Order, OrderItem
from .serializers import (
    CheckoutSerializer,
    OrderDetailSerializer,
    OrderListSerializer,
)


class OrderListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderListSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items')


class OrderDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderDetailSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items')


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        cart = get_user_cart(request.user)
        cart_items = list(cart.items.select_related('product', 'product__seller'))
        if not cart_items:
            return Response(
                {'detail': 'Your cart is empty.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        addr = data['address']

        total_price = sum(
            (item.product.price * item.quantity for item in cart_items),
            Decimal('0.00'),
        )

        with transaction.atomic():
            order = Order.objects.create(
                user=request.user,
                payment_method=data['payment_method'],
                occasion=data['occasion'],
                is_paid=(data['payment_method'] == PAYMENT_CARD),
                total_price=total_price,
                full_name=addr['full_name'],
                phone=addr['phone'],
                address=addr['address'],
                city=addr['city'],
                state=addr['state'],
                pincode=addr['pincode'],
            )
            order.order_number = f'ST-{order.id:04d}'
            order.save(update_fields=['order_number'])

            OrderItem.objects.bulk_create([
                OrderItem(
                    order=order,
                    product=item.product,
                    seller=item.product.seller,
                    product_title=item.product.title,
                    product_brand=item.product.brand,
                    product_weight=item.product.weight,
                    product_image_url=item.product.image_url,
                    price=item.product.price,
                    quantity=item.quantity,
                )
                for item in cart_items
            ])

            cart.items.all().delete()

        order = Order.objects.prefetch_related('items').get(pk=order.pk)
        return Response(OrderDetailSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        order = get_object_or_404(
            Order.objects.prefetch_related('items'),
            pk=pk,
            user=request.user,
        )
        if not order.can_cancel:
            return Response(
                {'detail': 'This order can no longer be cancelled.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.items.update(status=STATUS_CANCELLED)
            order.status = STATUS_CANCELLED
            order.save(update_fields=['status'])

        order.refresh_from_db()
        return Response(OrderDetailSerializer(order).data, status=status.HTTP_200_OK)
