@echo off
REM Levanta el cliente de React (Vite) en el puerto 5173
cd /d "%~dp0frontend"

if not exist node_modules (
    echo Instalando dependencias de Node...
    call npm install
)

echo.
echo Cliente en http://localhost:5173/
call npm run dev
pause
