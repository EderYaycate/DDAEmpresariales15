"""Entry point of the API: exchanges credentials for a pair of JWT tokens.

Week 15 replaces the database token of week 14 with a JWT. The difference
that matters is that a JWT is not stored on the server: it is signed, it
carries its own expiry date, and the server only checks the signature. That
makes it cheap to verify and impossible to "unissue" one by one, which is why
the access token is short lived and the refresh token can be blacklisted.
"""
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.serializers import LoginSerializer, UserSerializer


class LoginView(APIView):
    """POST /api/auth/login/  (also served at /api/auth/token/)

    Answers 200 with the identity and both tokens, or 400 with the error.
    """

    permission_classes = [AllowAny]
    authentication_classes = []  # logging in cannot require being logged in

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]
        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    """POST /api/auth/logout/ — blacklists the refresh token.

    The access token cannot be withdrawn: it is valid until it expires, which
    is why its life is measured in minutes. What this does is stop the session
    from being renewed, so a copied refresh token is useless from here on.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        raw = request.data.get("refresh")
        if not raw:
            return Response(
                {"detail": "Falta el token de refresco."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            RefreshToken(raw).blacklist()
        except TokenError:
            # Already expired or already blacklisted: the session is closed
            # either way, so this is not an error for the client.
            pass
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    """GET /api/auth/me/ — who is behind this token."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        data = UserSerializer(request.user).data
        data["is_staff"] = request.user.is_staff
        return Response(data)
