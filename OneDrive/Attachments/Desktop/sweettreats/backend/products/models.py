from django.conf import settings
from django.db import models


class Product(models.Model):
    CATEGORY_CAKES = 'Cakes'
    CATEGORY_PASTRIES = 'Pastries & Desserts'
    CATEGORY_COOKIES = 'Cookies & Biscuits'
    CATEGORY_BREADS = 'Breads & Buns'
    CATEGORY_SUGAR_FREE = 'Sugar-Free Treats'

    CATEGORY_CHOICES = [
        (CATEGORY_CAKES, CATEGORY_CAKES),
        (CATEGORY_PASTRIES, CATEGORY_PASTRIES),
        (CATEGORY_COOKIES, CATEGORY_COOKIES),
        (CATEGORY_BREADS, CATEGORY_BREADS),
        (CATEGORY_SUGAR_FREE, CATEGORY_SUGAR_FREE),
    ]

    AVAILABILITY_IN_STOCK = 'In Stock'
    AVAILABILITY_OUT_OF_STOCK = 'Out of Stock'
    AVAILABILITY_CHOICES = [
        (AVAILABILITY_IN_STOCK, AVAILABILITY_IN_STOCK),
        (AVAILABILITY_OUT_OF_STOCK, AVAILABILITY_OUT_OF_STOCK),
    ]

    title = models.CharField(max_length=200)
    brand = models.CharField(max_length=120)
    weight = models.CharField(max_length=50)
    is_eggless = models.BooleanField(default=False)
    category = models.CharField(max_length=60, choices=CATEGORY_CHOICES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image_url = models.CharField(max_length=500)
    rating = models.FloatField(default=4.5)
    total_reviews = models.IntegerField(default=0)
    availability = models.CharField(
        max_length=30,
        choices=AVAILABILITY_CHOICES,
        default=AVAILABILITY_IN_STOCK,
    )
    description = models.TextField(blank=True, default='')
    is_premium = models.BooleanField(default=False)
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='products',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.title} ({self.brand})'
