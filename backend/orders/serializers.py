"""Serializers of the orders.

The client sends only product and quantity. Price, subtotal and total are
decided by the server: a client that could send its own price could buy a
laptop for one sol.
"""
from rest_framework import serializers

from catalog.serializers import ProductSerializer
from orders.models import Order, OrderItem


class OrderItemReadSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "product", "quantity", "unit_price", "subtotal"]


class OrderItemWriteSerializer(serializers.Serializer):
    """What the client is allowed to send for each line. Nothing else."""

    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderReadSerializer(serializers.ModelSerializer):
    items = OrderItemReadSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Order
        fields = ["id", "username", "created_at", "status", "status_display", "total", "items"]


class OrderCreateSerializer(serializers.Serializer):
    items = OrderItemWriteSerializer(many=True)

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError("El pedido no puede estar vacío.")
        seen = set()
        for line in items:
            pid = line["product_id"]
            if pid in seen:
                raise serializers.ValidationError(
                    f"El producto {pid} aparece dos veces; envía una sola línea por producto."
                )
            seen.add(pid)
        return items
