"""Tests of the orders. The important one is the last unit."""
from decimal import Decimal

from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.test import APITestCase

from catalog.models import Category, Product
from orders.models import Order


class OrderApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="tester", password="pass-de-prueba-123")
        # Week 15: the token is a JWT, issued in memory and signed; it is not
        # a row in a table any more.
        self.access = str(RefreshToken.for_user(self.user).access_token)
        self.category = Category.objects.create(name="Periféricos")
        self.product = Product.objects.create(
            category=self.category, name="Teclado mecánico",
            price=Decimal("150.00"), stock=1,
        )

    def auth(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")

    # --- identity -----------------------------------------------------
    def test_orders_require_identity(self):
        """Hiding the screen in React is not enough: the API has to say no."""
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_returns_token_and_identity(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "tester", "password": "pass-de-prueba-123"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["username"], "tester")
        self.assertNotIn("password", response.data["user"])

    def test_login_with_wrong_password_fails(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "tester", "password": "incorrecta"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # --- the server owns the total ------------------------------------
    def test_total_is_calculated_by_the_server(self):
        self.auth()
        self.product.stock = 5
        self.product.save()
        response = self.client.post(
            "/api/orders/",
            {"items": [{"product_id": self.product.id, "quantity": 3}]},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(response.data["total"]), Decimal("450.00"))

    def test_client_cannot_send_its_own_price(self):
        """Even if the client sends a price, the server ignores it."""
        self.auth()
        self.product.stock = 5
        self.product.save()
        response = self.client.post(
            "/api/orders/",
            {"items": [{"product_id": self.product.id, "quantity": 1, "unit_price": "1.00"}]},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(response.data["total"]), Decimal("150.00"))

    # --- the last unit -------------------------------------------------
    def test_second_order_of_the_last_unit_is_rejected(self):
        self.auth()
        first = self.client.post(
            "/api/orders/",
            {"items": [{"product_id": self.product.id, "quantity": 1}]},
            format="json",
        )
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)

        second = self.client.post(
            "/api/orders/",
            {"items": [{"product_id": self.product.id, "quantity": 1}]},
            format="json",
        )
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Stock insuficiente", second.data["detail"])

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 0)       # never negative
        self.assertEqual(Order.objects.count(), 1)    # the failed one left nothing

    # --- each user sees only their own orders ---------------------------
    def test_user_only_sees_their_own_orders(self):
        other = User.objects.create_user(username="otro", password="otra-clave-123")
        Order.objects.create(user=other)
        self.auth()
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)
