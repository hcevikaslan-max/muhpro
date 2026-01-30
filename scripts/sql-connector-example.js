/**
 * SQL Veri Tabanı Entegrasyon Örneği (Connector)
 * 
 * Bu script, yerel SQL sunucunuzdan (Logo, Mikro, Netsis vb.) veri çekip
 * Web uygulamanıza (API) göndermek için bir örnektir.
 * 
 * Kurulum:
 * 1. Node.js yükleyin (https://nodejs.org/)
 * 2. Bir klasör oluşturun ve bu dosyayı içine atın.
 * 3. Terminali açıp şu komutu çalıştırın: npm install mssql axios dotenv
 * 4. .env dosyası oluşturup ayarlarınızı girin.
 * 5. Scripti çalıştırın: node connector.js
 */

require('dotenv').config();
const sql = require('mssql');
const axios = require('axios');

// 1. SQL Bağlantı Ayarları
const sqlConfig = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'LOGO_DB',
    server: process.env.DB_SERVER || 'localhost',
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    },
    options: {
        encrypt: false, // Local bağlantılar için genellikle false
        trustServerCertificate: true // Self-signed sertifikalar için true
    }
};

// 2. Web API Ayarları
const API_URL = process.env.API_URL || 'http://localhost:3000/api'; // Changed to base API URL
const API_KEY = process.env.API_KEY || 'YOUR_API_KEY_HERE';

async function fetchConfig() {
    try {
        console.log('Konfigürasyon alınıyor...');
        const response = await axios.get(`${API_URL}/settings/integrations`, {
            headers: { 'x-api-key': API_KEY }
        });
        return response.data;
    } catch (error) {
        console.error('Konfigürasyon hatası:', error.response?.data || error.message);
        throw error;
    }
}

async function runTask(pool, taskName, query, apiUrl) {
    if (!query) return;
    
    console.log(`${taskName} görevi çalıştırılıyor...`);
    try {
        const result = await pool.request().query(query);
        console.log(`${taskName}: ${result.recordset.length} kayıt bulundu. Gönderiliyor...`);

        // Map data based on task
        let payloadData = [];
        if (taskName === 'CONTACTS') {
            payloadData = result.recordset.map(row => ({
                taxNumber: row.TaxNumber,
                name: row.Name,
                email: row.Email,
                phone: row.Phone,
                taxOffice: row.TaxOffice,
                address: row.Address
            }));
        } else if (taskName === 'BALANCES') {
            payloadData = result.recordset.map(row => ({
                taxNumber: row.TaxNumber,
                balance: row.Balance
            }));
        } else if (taskName === 'AGING') {
             // Not implemented in API yet, but logic would be similar
             return; 
        }

        if (payloadData.length > 0) {
            const response = await axios.post(`${API_URL}/integrations/sync`, {
                type: taskName,
                data: payloadData
            }, {
                headers: {
                    'x-api-key': API_KEY,
                    'Content-Type': 'application/json'
                }
            });
            console.log(`${taskName} Senkronizasyon Başarılı:`, response.data);
        }
    } catch (err) {
        console.error(`${taskName} hatası:`, err.message);
    }
}

async function sync() {
    let pool = null;
    try {
        // 1. Get Config from Cloud
        const config = await fetchConfig();
        console.log(`ERP Türü: ${config.erpType}`);
        
        // 2. Connect to Local SQL
        console.log('SQL Sunucusuna bağlanılıyor...');
        pool = await sql.connect(sqlConfig);
        console.log('Bağlantı başarılı!');

        // 3. Run Tasks based on Config
        if (config.queries.contacts) {
            await runTask(pool, 'CONTACTS', config.queries.contacts);
        }
        
        if (config.queries.balances) {
             await runTask(pool, 'BALANCES', config.queries.balances);
        }

    } catch (err) {
        console.error('Genel Hata:', err);
    } finally {
        if (pool) {
            try {
                await sql.close();
            } catch(e) {}
        }
    }
}

// Start
sync();
// Optional: Set interval based on config (would need persistent process)
// setInterval(sync, config.interval * 60 * 1000);
