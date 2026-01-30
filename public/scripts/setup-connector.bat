@echo off
echo MuhPro SQL Connector Kurulumu
echo ------------------------------
echo 1. Node.js yuklu degilse lutfen yukleyin (https://nodejs.org)
echo 2. Bagimli paketler yukleniyor...
npm install mssql node-fetch dotenv
echo 3. Kurulum tamamlandi. 
echo Lutfen .env dosyasini olusturun ve sql-connector-example.js dosyasini duzenleyin.
echo Baslatmak icin: node sql-connector-example.js
pause
