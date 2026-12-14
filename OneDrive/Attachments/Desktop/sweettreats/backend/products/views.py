from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics
from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .filters import ProductFilter
from .models import Product
from .pagination import ProductPagination
from .permissions import IsProductOwner, IsSeller
from .serializers import ProductSerializer


def get_visible_products(user):
    """Return products visible to the requesting user (Premium Cakes require login)."""
    if user and user.is_authenticated:
        return Product.objects.all().order_by('id')
    return Product.objects.filter(is_premium=False).order_by('id')


class ProductListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    pagination_class = ProductPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = ProductFilter
    search_fields = ['title', 'brand']
    ordering_fields = ['price', 'rating', 'id']
    ordering = ['id']

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsSeller()]
        return [AllowAny()]

    def get_queryset(self):
        return get_visible_products(self.request.user)

    def list(self, request, *args, **kwargs):
        if (
            request.query_params.get('is_premium', '').lower() == 'true'
            and not request.user.is_authenticated
        ):
            raise NotAuthenticated('Authentication required to view Premium Cakes.')
        return super().list(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)


class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProductSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated(), IsProductOwner()]

    def get_queryset(self):
        return Product.objects.all()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.is_premium and not request.user.is_authenticated:
            raise NotAuthenticated('Authentication required to view Premium Cakes.')
        serializer = self.get_serializer(instance)
        return Response(serializer.data)
