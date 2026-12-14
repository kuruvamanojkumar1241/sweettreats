from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    fieldsets = BaseUserAdmin.fieldsets + (
        ('SweetTreats Role', {'fields': ('user_type',)}),
    )
    list_display = ('username', 'email', 'user_type', 'is_staff')
