
/**
 * MuhPro SQL Connector Example
 * 
 * Bu script, yerel SQL veritabanınızdan verileri çekip MuhPro API'sine gönderir.
 * 
 * Kurulum:
 * 1. Node.js yüklü olduğundan emin olun.
 * 2. Gerekli paketleri kurun: npm install mssql node-fetch dotenv
 * 3. .env dosyasını oluşturun ve API anahtarınızı ekleyin.
 * 4. Sorguları kendi veritabanınıza göre düzenleyin.
 * 5. Çalıştırın: node sql-connector-example.js
 */

const sql = require('mssql');
const fetch = require('node-fetch');
require('dotenv').config();

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: {
        encrypt: true,
        trustServerCertificate: true
    }
};

const API_KEY = process.env.MTBK_API_KEY;
const API_URL = 'https://app.muhpro.com/api/integrations/sync';

async function syncData() {
    try {
        console.log('Veritabanına bağlanılıyor...');
        let pool = await sql.connect(config);

        // Örnek Sorgu: Cariler
        console.log('Cariler çekiliyor...');
        let contacts = await pool.request().query('SELECT CODE as TaxNumber, DEFINITION_ as Name, EMAILADDR as Email FROM LG_001_CLCARD');
        
        // Örnek Sorgu: Bakiyeler
        console.log('Bakiyeler çekiliyor...');
        let balances = await pool.request().query('SELECT C.CODE as TaxNumber, SUM(T.DEBIT - T.CREDIT) as Balance FROM LG_001_01_CLTOTFIL T JOIN LG_001_CLCARD C ON C.LOGICALREF = T.CARDREF GROUP BY C.CODE');

        const payload = {
            apiKey: API_KEY,
            contacts: contacts.recordset,
            balances: balances.recordset,
            timestamp: new Date().toISOString()
        };

        console.log('Veriler API\'ye gönderiliyor...');
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();
        if (response.ok) {
            console.log('Senkronizasyon başarılı:', result.message);
        } else {
            console.error('Hata:', result.error);
        }

    } catch (err) {
        console.error('Senkronizasyon hatası:', err);
    } finally {
        sql.close();
    }
}

// Hemen çalıştır
syncData();

// Belirli aralıklarla çalıştır (Örn: her 60 dakikada bir)
// setInterval(syncData, 60 * 60 * 1000);
