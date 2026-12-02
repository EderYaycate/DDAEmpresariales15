"""Serializers of the identity: who the user is, and what is needed to log in."""
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import serializers


class UserSerializer(serializers.ModelSerializer):
    """What the client is allowed to know about the user.

    The password is NOT here. Not even hashed: a field that is never sent
    cannot leak by accident.
    """

    class Meta:
        model = User
        # is_staff is here because the client needs to know whether to show the
        # product form. It is a hint for the interface, not a permission: the
        # permission is checked again in the API on every write.
        fields = ["id", "username", "first_name", "last_name", "email", "is_staff"]


class LoginSerializer(serializers.Serializer):
    """Credentials coming in. Validation is delegated to Django's own
    authentication system, so the password rules and the hashing stay in one place."""

    username = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs.get("username"),
            password=attrs.get("password"),
        )
        if user is None:
            # Same message for a wrong user and a wrong password: telling them
            # apart would let someone find out which usernames exist.
            raise serializers.ValidationError(
                {"detail": "Usuario o contraseña incorrectos."}, code="authorization"
            )
        if not user.is_active:
            raise serializers.ValidationError(
                {"detail": "La cuenta está desactivada."}, code="authorization"
            )
        attrs["user"] = user
        return attrs
