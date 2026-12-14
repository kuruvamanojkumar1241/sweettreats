from django.contrib import admin

from .models import Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'brand', 'category', 'price', 'is_eggless', 'is_premium', 'availability', 'seller')
    list_filter = ('category', 'is_eggless', 'is_premium', 'availability')
    search_fields = ('title', 'brand')
