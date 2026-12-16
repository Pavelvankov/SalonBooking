@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo Запуск сервера SalonBooking (http://localhost:5000)...
echo Для остановки нажмите Ctrl+C.
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:5000/"
dotnet run --project SalonBooking\SalonBooking.csproj

pause
