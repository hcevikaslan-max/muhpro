@echo off
title MTBK Web Uygulamasi
echo Web Uygulamasi Baslatiliyor...

cd /d "%~dp0"

if not exist "node_modules" (
    echo Bagimliliklar yukleniyor...
    call npm install
)

echo Sunucu baslatiliyor (Development)...
call npm run dev

pause
