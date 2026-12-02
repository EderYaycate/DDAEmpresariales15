"""Tests of the catalogue permissions.

What is being checked here is the difference the week asks for: reading is
public, writing is not, and having a token is not the same as being the shop.
"""
from decimal import Decimal

from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from catalog.models import Category, Product


class CatalogPermissionTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Periféricos")
        self.product = Product.objects.create(
            category=self.category,
            name="Teclado mecánico",
            price=Decimal("150.00"),
            stock=5,
        )
        self.customer = User.objects.create_user(
            username="cliente", password="clave-de-prueba-123"
        )
        self.staff = User.objects.create_user(
            username="tienda", password="clave-de-prueba-123", is_staff=True
        )

    def auth_as(self, user):
        access = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def new_product_payload(self):
        return {
            "name": "Mouse inalámbrico",
            "description": "De prueba",
            "price": "80.00",
            "stock": 3,
            "category_id": self.category.id,
        }

    # --- reading is public --------------------------------------------
    def test_anyone_can_read_the_catalogue(self):
        """A visitor who has not logged in must be able to browse the shop."""
        self.assertEqual(self.client.get("/api/products/").status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get("/api/categories/").status_code, status.HTTP_200_OK)

    def test_anyone_can_read_one_product(self):
        response = self.client.get(f"/api/products/{self.product.id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # --- writing is not -----------------------------------------------
    def test_anonymous_cannot_create_a_product(self):
        response = self.client.post("/api/products/", self.new_product_payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_a_customer_with_a_valid_token_cannot_create_a_product(self):
        """The point of the week: a token proves who you are, not what you may do."""
        self.auth_as(self.customer)
        response = self.client.post("/api/products/", self.new_product_payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_a_customer_cannot_delete_a_product(self):
        self.auth_as(self.customer)
        response = self.client.delete(f"/api/products/{self.product.id}/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Product.objects.filter(id=self.product.id).exists())

    def test_the_shop_can_create_a_product(self):
        self.auth_as(self.staff)
        response = self.client.post("/api/products/", self.new_product_payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_an_invented_token_is_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer esto.no.es-un-token")
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
