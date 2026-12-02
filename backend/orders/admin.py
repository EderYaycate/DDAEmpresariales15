"""The order is shown with its lines inside the same form: a line on its own
means nothing without its order."""
from django.contrib import admin

from orders.models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["subtotal_display"]
    fields = ["product", "quantity", "unit_price", "subtotal_display"]

    @admin.display(description="subtotal")
    def subtotal_display(self, obj):
        if obj.pk is None:
            return "-"
        return f"S/ {obj.subtotal:.2f}"


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "created_at", "status", "total", "line_count"]
    list_filter = ["status", "created_at"]
    search_fields = ["id", "user__username"]
    date_hierarchy = "created_at"
    inlines = [OrderItemInline]
    readonly_fields = ["created_at", "total"]

    @admin.display(description="líneas")
    def line_count(self, obj):
        return obj.items.count()
