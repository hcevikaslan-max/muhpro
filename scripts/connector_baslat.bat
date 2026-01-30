@echo off
title MTBK SQL Connector
echo SQL Connector Baslatiliyor...

cd /d "%~dp0"

if not exist "node_modules" (
    echo Ilk kurulum yapiliyor (npm install)...
    call npm install mssql axios dotenv
)

echo Baglanti kuruluyor...
node sql-connector-example.js

echo.
echo Islem tamamlandi veya hata olustu.
pause
