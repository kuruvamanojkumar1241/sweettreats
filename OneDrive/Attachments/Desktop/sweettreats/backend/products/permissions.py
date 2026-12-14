from rest_framework.permissions import BasePermission


class IsSeller(BasePermission):
    message = 'Only sellers can perform this action.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.user_type == 'seller'
        )


class IsProductOwner(BasePermission):
    message = 'You do not have permission to modify this product.'

    def has_object_permission(self, request, view, obj):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.user_type == 'seller'
            and obj.seller_id == request.user.id
        )
