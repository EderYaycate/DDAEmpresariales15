@echo off
REM Copiar este archivo como iniciar-backend.bat y poner las credenciales
REM que acordo el equipo. El archivo con credenciales NO se sube al repo.
cd /d "%~dp0backend"

if not exist .env (
    echo Falta backend\.env. Copia backend\.env.ejemplo como backend\.env
    echo y escribe una clave secreta nueva antes de continuar.
    pause
    exit /b 1
)

if not exist venv (
    echo Creando entorno virtual...
    python -m venv venv
)
call venv\Scripts\activate.bat

echo Instalando dependencias...
python -m pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt

echo Aplicando migraciones...
python manage.py migrate

echo Cargando el catalogo de prueba...
python manage.py seed_catalog

echo Creando los usuarios de prueba...
python manage.py seed_users --user1 USUARIO1 --pass1 CLAVE1 --user2 USUARIO2 --pass2 CLAVE2

echo.
echo API en http://127.0.0.1:8001/api/
python manage.py runserver 8001
pause
