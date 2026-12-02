"""Orders of the shop (week 14).

Two models and one decision worth explaining: OrderItem keeps its OWN copy of the
price. It does not read it from the product. If tomorrow the shop raises the price
of a keyboard, the orders already placed have to keep showing what the customer
actually paid, and a foreign key to Product would show the new price instead.
"""
from decimal import Decimal

from django.contrib.auth.models import User
from django.db import models

from catalog.models import Product


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "pendiente"
        PAID = "PAID", "pagado"
        SHIPPED = "SHIPPED", "enviado"
        CANCELLED = "CANCELLED", "cancelado"

    user = models.ForeignKey(
        User, verbose_name="usuario", related_name="orders", on_delete=models.PROTECT
    )
    created_at = models.DateTimeField("fecha", auto_now_add=True)
    status = models.CharField(
        "estado", max_length=12, choices=Status.choices, default=Status.PENDING
    )
    total = models.DecimalField("total", max_digits=10, decimal_places=2, default=Decimal("0.00"))

    class Meta:
        verbose_name = "pedido"
        verbose_name_plural = "pedidos"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Pedido #{self.pk} de {self.user.username}"

    def recalculate_total(self):
        """Adds up the lines. The total is NEVER taken from the client."""
        self.total = sum(
            (line.subtotal for line in self.items.all()), Decimal("0.00")
        )
        return self.total


class OrderItem(models.Model):
    order = models.ForeignKey(
        Order, verbose_name="pedido", related_name="items", on_delete=models.CASCADE
    )
    product = models.ForeignKey(
        Product, verbose_name="producto", related_name="order_items", on_delete=models.PROTECT
    )
    quantity = models.PositiveIntegerField("cantidad", default=1)
    unit_price = models.DecimalField(
        "precio unitario", max_digits=10, decimal_places=2,
        help_text="Precio del producto en el momento de la compra.",
    )

    class Meta:
        verbose_name = "línea del pedido"
        verbose_name_plural = "líneas del pedido"
        ordering = ["id"]

    def __str__(self):
        return f"{self.quantity} x {self.product.name}"

    @property
    def subtotal(self):
        return self.unit_price * self.quantity
