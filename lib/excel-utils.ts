import * as XLSX from 'xlsx';

export interface ReconciliationTemplateRow {
  'Unvan': string;
  'VKN': string;
  'Eposta': string;
  'Tur': string;
  'Donem': string;
  'Tutar': number;
  'Not': string;
}

export const downloadReconciliationTemplate = () => {
  const templateData: ReconciliationTemplateRow[] = [
    {
      'Unvan': 'Örnek Şirket A.Ş.',
      'VKN': '1234567890',
      'Eposta': 'ornek@firmam.com',
      'Tur': 'BA',
      'Donem': '2024-01',
      'Tutar': 10000.00,
      'Not': 'Ocak ayı BA mutabakatı'
    },
    {
      'Unvan': 'Demo Limited Şirketi',
      'VKN': '0987654321',
      'Eposta': 'demo@demofirma.com',
      'Tur': 'BS',
      'Donem': '2024-01',
      'Tutar': 15000.00,
      'Not': 'Ocak ayı BS mutabakatı'
    },
    {
      'Unvan': 'Test Anonim Şirketi',
      'VKN': '1122334455',
      'Eposta': 'test@testfirma.com',
      'Tur': 'CARI',
      'Donem': '2024-01',
      'Tutar': 25000.00,
      'Not': 'Ocak ayı cari mutabakatı'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);
  
  // Sütun genişliklerini ayarla
  const colWidths = [
    { wch: 30 }, // Unvan
    { wch: 15 }, // VKN
    { wch: 25 }, // Eposta
    { wch: 10 }, // Tur
    { wch: 12 }, // Donem
    { wch: 15 }, // Tutar
    { wch: 40 }  // Not
  ];
  ws['!cols'] = colWidths;

  // Başlık satırını biçimlendir
  const headerRange = XLSX.utils.decode_range(ws['!ref'] || 'A1:G1');
  for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
    if (ws[cellAddress]) {
      ws[cellAddress].s = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "4472C4" } },
        alignment: { horizontal: "center", vertical: "center" }
      };
    }
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Mutabakat Rehber Şablonu');
  
  // Açıklama sayfası ekle
  const infoData = [
    ['MUTABAKAT REHBER ŞABLONU - KULLANIM TALİMATI'],
    [''],
    ['Bu Excel dosyası, toplu mutabakat verilerini sisteme yüklemek için kullanılır.'],
    ['Lütfen aşağıdaki kurallara dikkat edin:'],
    [''],
    ['1. ZORUNLU ALANLAR:'],
    ['   - Unvan: Şirketin ticari unvanı'],
    ['   - VKN: Vergi kimlik numarası (10 haneli)'],
    ['   - Tur: Mutabakat türü (BA, BS, veya CARI)'],
    ['   - Donem: Dönem bilgisi (YYYY-MM formatında, örn: 2024-01)'],
    ['   - Tutar: Mutabakat tutarı (sayısal değer)'],
    [''],
    ['2. OPSİYONEL ALANLAR:'],
    ['   - Eposta: Karşı tarafın e-posta adresi'],
    ['   - Not: Ek açıklamalar'],
    [''],
    ['3. MUTABAKAT TÜRLERİ:'],
    ['   - BA: Beyanname Alış (gider kalemleri)'],
    ['   - BS: Beyanname Satış (gelir kalemleri)'],
    ['   - CARI: Cari hesap mutabakatı'],
    [''],
    ['4. ÖRNEK KULLANIM:'],
    ['   Aşağıdaki örnek satırları referans olarak kullanabilirsiniz.'],
    ['   Kendi verilerinizi bu formata uygun olarak girin.'],
    [''],
    ['5. DOSYA YÜKLEME:'],
    ['   - Verilerinizi girdikten sonra dosyayı kaydedin.'],
    ['   - Mutabakat yönetimi sayfasındaki "Excelden Yükle" butonuna tıklayın.'],
    ['   - Dosyanızı seçin ve yükleme işlemini tamamlayın.'],
    [''],
    ['NOT: Türkiye Cumhuriyeti Merkez Bankası kurları otomatik olarak alınacaktır.']
  ];
  
  const infoWs = XLSX.utils.aoa_to_sheet(infoData);
  infoWs['!cols'] = [{ wch: 80 }];
  XLSX.utils.book_append_sheet(wb, infoWs, 'Kullanım Talimatı');

  // Excel dosyasını indir
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mutabakat-rehber-sablonu.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const exportReconciliationsToExcel = (reconciliations: any[]) => {
  const exportData = reconciliations.map(rec => ({
    'Şirket': rec.receiver?.name || '',
    'VKN': rec.receiver?.taxNumber || '',
    'Eposta': rec.receiverEmail || '',
    'Tür': rec.type || '',
    'Dönem': rec.period || '',
    'Tutar': rec.amount || 0,
    'Para Birimi': rec.currency || 'TRY',
    'Durum': rec.status || '',
    'Notlar': rec.notes || '',
    'Oluşturulma Tarihi': rec.createdAt ? new Date(rec.createdAt).toLocaleDateString('tr-TR') : '',
    'Cevap Tarihi': rec.respondedAt ? new Date(rec.respondedAt).toLocaleDateString('tr-TR') : '',
    'E-posta Gönderim Tarihi': rec.emailSentAt ? new Date(rec.emailSentAt).toLocaleDateString('tr-TR') : '',
    'Görüntülenme Tarihi': rec.emailViewedAt ? new Date(rec.emailViewedAt).toLocaleDateString('tr-TR') : ''
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  
  // Sütun genişliklerini ayarla
  const colWidths = [
    { wch: 30 }, // Şirket
    { wch: 15 }, // VKN
    { wch: 25 }, // Eposta
    { wch: 10 }, // Tür
    { wch: 12 }, // Dönem
    { wch: 15 }, // Tutar
    { wch: 10 }, // Para Birimi
    { wch: 12 }, // Durum
    { wch: 40 }, // Notlar
    { wch: 15 }, // Oluşturulma Tarihi
    { wch: 15 }, // Cevap Tarihi
    { wch: 20 }, // E-posta Gönderim Tarihi
    { wch: 20 }  // Görüntülenme Tarihi
  ];
  ws['!cols'] = colWidths;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Mutabakatlar');

  // Excel dosyasını indir
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `mutabakatlar-${new Date().toISOString().split('T')[0]}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const parseReconciliationExcel = async (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Get raw data
        const rawData = XLSX.utils.sheet_to_json(worksheet);
        
        // Normalize keys
        const normalizedData = rawData.map((row: any) => {
          const newRow: any = {};
          
          // Helper to find value by possible keys
          const findValue = (keys: string[]) => {
            for (const key of keys) {
              // Exact match
              if (row[key] !== undefined) return row[key];
              
              // Case insensitive match
              const rowKey = Object.keys(row).find(k => k.toLowerCase().trim() === key.toLowerCase());
              if (rowKey && row[rowKey] !== undefined) return row[rowKey];
            }
            return undefined;
          };

          newRow['VergiNo'] = findValue(['VergiNo', 'VKN', 'Vergi No', 'TcKimlikNo', 'TCKN']);
          newRow['Unvan'] = findValue(['Unvan', 'Şirket', 'Firma', 'Ad', 'Name', 'Cari Adı', 'Cari Adi']);
          newRow['Eposta'] = findValue(['Eposta', 'Email', 'Mail', 'E-posta']);
          newRow['Tur'] = findValue(['Tur', 'Tür', 'Type', 'Mutabakat Türü']);
          newRow['Donem'] = findValue(['Donem', 'Dönem', 'Period', 'Tarih']);
          newRow['Tutar'] = findValue(['Tutar', 'Amount', 'Bakiye', 'Balance']);
          newRow['Not'] = findValue(['Not', 'Note', 'Aciklama', 'Açıklama']);
          newRow['Telefon'] = findValue(['Telefon', 'Phone', 'Tel', 'Cep']);
          newRow['Adres'] = findValue(['Adres', 'Address']);

          // Keep original row data for reference
          return { ...row, ...newRow };
        });

        resolve(normalizedData);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};