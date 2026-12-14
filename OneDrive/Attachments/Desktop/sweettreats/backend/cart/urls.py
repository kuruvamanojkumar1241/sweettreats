from django.urls import path

from .views import CartAddView, CartItemDetailView, CartView

urlpatterns = [
    path('', CartView.as_view(), name='cart-detail'),
    path('add/', CartAddView.as_view(), name='cart-add'),
    path('items/<int:pk>/', CartItemDetailView.as_view(), name='cart-item-detail'),
]
