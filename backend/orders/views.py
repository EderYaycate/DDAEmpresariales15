"""Views of the orders.

Everything here requires identity. Hiding the screen in React does not stop
anyone from calling the API with curl, so the lock has to be on this side.
"""
from decimal import Decimal

from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from catalog.models import Product
from orders.models import Order, OrderItem
from orders.serializers import OrderCreateSerializer, OrderReadSerializer


class OrderViewSet(viewsets.ModelViewSet):
    """GET  /api/orders/   -> only the orders of whoever is logged in
    POST /api/orders/   -> creates the order, discounts stock and returns it
    """

    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        # The filter is here and not in the client: an order belongs to one
        # person and nobody else gets to read it.
        return (
            Order.objects.filter(user=self.request.user)
            .prefetch_related("items__product__category")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return OrderCreateSerializer
        return OrderReadSerializer

    def create(self, request, *args, **kwargs):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lines = serializer.validated_data["items"]

        try:
            order = self._place_order(request.user, lines)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            OrderReadSerializer(order).data, status=status.HTTP_201_CREATED
        )

    @transaction.atomic
    def _place_order(self, user, lines):
        """Creates the order inside one transaction.

        select_for_update locks the product rows until the transaction ends, so
        two orders for the last unit cannot both read stock = 1 and both pass.
        The second one waits, reads stock = 0 and is rejected. Without the lock
        the stock would go negative.
        """
        product_ids = [line["product_id"] for line in lines]
        products = {
            p.id: p
            for p in Product.objects.select_for_update().filter(id__in=product_ids)
        }

        missing = set(product_ids) - set(products)
        if missing:
            raise ValueError(f"No existe el producto {sorted(missing)[0]}.")

        order = Order.objects.create(user=user, status=Order.Status.PENDING)
        total = Decimal("0.00")

        for line in lines:
            product = products[line["product_id"]]
            quantity = line["quantity"]

            if product.stock < quantity:
                # Rolls back the whole transaction: no half orders.
                raise ValueError(
                    f"Stock insuficiente de «{product.name}»: "
                    f"quedan {product.stock} y se pidieron {quantity}."
                )

            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=quantity,
                unit_price=product.price,  # the price of TODAY, frozen in the line
            )
            product.stock -= quantity
            product.save(update_fields=["stock"])
            total += product.price * quantity

        order.total = total
        order.save(update_fields=["total"])
        return order
