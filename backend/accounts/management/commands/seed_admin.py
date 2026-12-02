"""Creates the administrator used to review the orders in the Django admin."""
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Crea o actualiza el superusuario del laboratorio."

    def add_arguments(self, parser):
        parser.add_argument("--username", required=True)
        parser.add_argument("--password", required=True)

    def handle(self, *args, **options):
        user, created = User.objects.get_or_create(username=options["username"])
        user.set_password(options["password"])
        user.is_staff = True
        user.is_superuser = True
        user.save()
        verb = "creado" if created else "actualizado"
        self.stdout.write(self.style.SUCCESS(f"Superusuario {user.username} {verb}."))
