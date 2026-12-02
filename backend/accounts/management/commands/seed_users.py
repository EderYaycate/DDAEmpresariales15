"""Creates the two test users of the lab.

The credentials are passed as arguments on purpose: the team agrees on them,
they are not written into the repository.

    python manage.py seed_users --user1 ana --pass1 ... --user2 luis --pass2 ...
"""
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Crea los dos usuarios de prueba del laboratorio."

    def add_arguments(self, parser):
        parser.add_argument("--user1", required=True)
        parser.add_argument("--pass1", required=True)
        parser.add_argument("--user2", required=True)
        parser.add_argument("--pass2", required=True)

    def handle(self, *args, **options):
        pairs = [
            (options["user1"], options["pass1"]),
            (options["user2"], options["pass2"]),
        ]
        for username, raw_password in pairs:
            user, created = User.objects.get_or_create(username=username)
            user.set_password(raw_password)  # hashed by Django, never stored in clear
            user.is_active = True
            user.save()
            verb = "creado" if created else "actualizado"
            self.stdout.write(self.style.SUCCESS(f"Usuario {username} {verb}."))
