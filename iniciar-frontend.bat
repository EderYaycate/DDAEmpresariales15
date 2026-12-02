cd /d "%~dp0frontend"
if not exist node_modules npm install
npm run dev > "%~dp0frontend-log.txt" 2>&1
pause
