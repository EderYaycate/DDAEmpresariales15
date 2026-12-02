"""Permissions shared by the API.

Keeping them here instead of writing the rule inside each view means the rule
is read once, in one place, and every view that needs it says so by name.
"""
from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsStaffOrReadOnly(BasePermission):
    """Anyone may read; only the shop's staff may write.

    Reading the catalogue is public: a visitor who has not logged in must be
    able to browse the shop. Creating, editing or deleting a product is work
    for the shop, so having a valid token is not enough —any customer has
    one— and the user must also be marked as staff.
    """

    message = "Solo el personal de la tienda puede modificar el catálogo."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)
