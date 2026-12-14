from datetime import timedelta
from decimal import Decimal
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import filters, generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import (
    STATUS_CANCELLED,
    STATUS_DELIVERED,
    STATUS_PLACED,
    STATUS_SHIPPED,
    OrderItem,
    recompute_order_status,
)
from products.models import Product
from products.pagination import ProductPagination
from products.permissions import IsSeller

from .serializers import (
    NEXT_STATUS_MAP,
    SellerOrderItemSerializer,
    SellerProductSerializer,
)


class SellerProductListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsSeller]
    serializer_class = SellerProductSerializer
    pagination_class = ProductPagination
    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'brand', 'category']

    def get_queryset(self):
        return Product.objects.filter(seller=self.request.user).order_by('id')


class SellerOrderListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsSeller]
    serializer_class = SellerOrderItemSerializer

    def get_queryset(self):
        return (
            OrderItem.objects.filter(seller=self.request.user)
            .select_related('order')
            .order_by('-order__created_at', '-id')
        )


class SellerOrderItemAdvanceView(APIView):
    permission_classes = [IsAuthenticated, IsSeller]

    def patch(self, request, pk):
        item = get_object_or_404(OrderItem.objects.select_related('order'), pk=pk)
        if item.seller_id != request.user.id:
            return Response(
                {'detail': 'You do not have permission to update this order row.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        next_status = NEXT_STATUS_MAP.get(item.status)
        if not next_status:
            return Response(
                {'detail': f'Cannot advance an item with status "{item.status}".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        requested_status = request.data.get('status')
        if requested_status and requested_status != next_status:
            return Response(
                {'detail': f'Next valid status is "{next_status}".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        item.status = next_status
        item.save(update_fields=['status'])
        recompute_order_status(item.order)

        return Response(SellerOrderItemSerializer(item).data, status=status.HTTP_200_OK)


class SellerDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsSeller]

    def get(self, request):
        items = list(
            OrderItem.objects.filter(seller=request.user)
            .select_related('order')
            .order_by('-order__created_at', '-id')
        )
        active_items = [item for item in items if item.status != STATUS_CANCELLED]

        total_revenue = sum(
            (item.price * item.quantity for item in active_items),
            Decimal('0.00'),
        )
        distinct_orders = {item.order_id for item in active_items}
        total_items_sold = sum(item.quantity for item in active_items)
        total_products = Product.objects.filter(seller=request.user).count()

        pending_items = [item for item in items if item.status == STATUS_PLACED]

        today = timezone.localdate()
        start_date = today - timedelta(days=6)
        day_buckets = {}
        for offset in range(7):
            day = start_date + timedelta(days=offset)
            day_buckets[day] = {
                'date': day.isoformat(),
                'label': day.strftime('%a %d'),
                'revenue': Decimal('0.00'),
                'items_count': 0,
            }

        for item in active_items:
            local_day = timezone.localtime(item.order.created_at).date()
            if local_day in day_buckets:
                day_buckets[local_day]['revenue'] += item.price * item.quantity
                day_buckets[local_day]['items_count'] += item.quantity

        daily_sales = [
            {
                'date': bucket['date'],
                'label': bucket['label'],
                'revenue': float(bucket['revenue']),
                'items_count': bucket['items_count'],
            }
            for bucket in day_buckets.values()
        ]

        product_totals = {}
        for item in active_items:
            entry = product_totals.setdefault(
                item.product_title,
                {'product_title': item.product_title, 'units_sold': 0, 'revenue': Decimal('0.00')},
            )
            entry['units_sold'] += item.quantity
            entry['revenue'] += item.price * item.quantity

        top_products = sorted(
            product_totals.values(),
            key=lambda entry: (-entry['units_sold'], -entry['revenue']),
        )[:5]
        top_products = [
            {
                'product_title': entry['product_title'],
                'units_sold': entry['units_sold'],
                'revenue': f"{entry['revenue']:.2f}",
            }
            for entry in top_products
        ]

        status_counts = {
            STATUS_PLACED: 0,
            STATUS_SHIPPED: 0,
            STATUS_DELIVERED: 0,
            STATUS_CANCELLED: 0,
        }
        for item in items:
            if item.status in status_counts:
                status_counts[item.status] += 1

        return Response({
            'total_revenue': f'{total_revenue:.2f}',
            'total_orders': len(distinct_orders),
            'total_items_sold': total_items_sold,
            'total_products': total_products,
            'still_to_ship_count': len(pending_items),
            'still_to_ship': SellerOrderItemSerializer(pending_items[:5], many=True).data,
            'daily_sales': daily_sales,
            'top_products': top_products,
            'items_by_status': status_counts,
        })
