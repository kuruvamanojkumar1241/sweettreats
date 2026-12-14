from django.conf import settings
from django.db import models
from django.utils import timezone

from products.models import Product

STATUS_PLACED = 'placed'
STATUS_SHIPPED = 'shipped'
STATUS_DELIVERED = 'delivered'
STATUS_CANCELLED = 'cancelled'

ORDER_STATUS_CHOICES = [
    (STATUS_PLACED, STATUS_PLACED),
    (STATUS_SHIPPED, STATUS_SHIPPED),
    (STATUS_DELIVERED, STATUS_DELIVERED),
    (STATUS_CANCELLED, STATUS_CANCELLED),
]

PAYMENT_COD = 'COD'
PAYMENT_CARD = 'CARD'
PAYMENT_METHOD_CHOICES = [
    (PAYMENT_COD, PAYMENT_COD),
    (PAYMENT_CARD, PAYMENT_CARD),
]

OCCASION_NONE = 'NONE'
OCCASION_BIRTHDAY = 'BIRTHDAY'
OCCASION_ANNIVERSARY = 'ANNIVERSARY'
OCCASION_CHOICES = [
    (OCCASION_NONE, OCCASION_NONE),
    (OCCASION_BIRTHDAY, OCCASION_BIRTHDAY),
    (OCCASION_ANNIVERSARY, OCCASION_ANNIVERSARY),
]


class Order(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='orders',
    )
    order_number = models.CharField(max_length=20, blank=True)
    payment_method = models.CharField(max_length=10, choices=PAYMENT_METHOD_CHOICES)
    occasion = models.CharField(
        max_length=20,
        choices=OCCASION_CHOICES,
        default=OCCASION_NONE,
    )
    is_paid = models.BooleanField(default=False)
    status = models.CharField(
        max_length=20,
        choices=ORDER_STATUS_CHOICES,
        default=STATUS_PLACED,
    )
    total_price = models.DecimalField(max_digits=10, decimal_places=2)

    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    pincode = models.CharField(max_length=20)

    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at', '-id']

    @property
    def can_cancel(self):
        items = list(self.items.all())
        return self.status == STATUS_PLACED and all(
            item.status == STATUS_PLACED for item in items
        )

    def __str__(self):
        return self.order_number or f'Order #{self.id}'


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(
        Product,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='order_items',
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='seller_order_items',
    )
    product_title = models.CharField(max_length=200)
    product_brand = models.CharField(max_length=120)
    product_weight = models.CharField(max_length=50)
    product_image_url = models.CharField(max_length=500)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    status = models.CharField(
        max_length=20,
        choices=ORDER_STATUS_CHOICES,
        default=STATUS_PLACED,
    )

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.quantity} x {self.product_title} ({self.status})'


def recompute_order_status(order):
    """Update order status (and COD is_paid) from the slowest item row."""
    items = list(order.items.all())
    if not items:
        return order

    if all(item.status == STATUS_CANCELLED for item in items):
        order.status = STATUS_CANCELLED
    else:
        active_items = [item for item in items if item.status != STATUS_CANCELLED]
        if all(item.status == STATUS_DELIVERED for item in active_items):
            order.status = STATUS_DELIVERED
            if order.payment_method == PAYMENT_COD:
                order.is_paid = True
        elif all(item.status in (STATUS_SHIPPED, STATUS_DELIVERED) for item in active_items):
            order.status = STATUS_SHIPPED
        else:
            order.status = STATUS_PLACED

    order.save(update_fields=['status', 'is_paid'])
    return order
