import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import * as dotenv from 'dotenv'
import * as bcrypt from 'bcryptjs'

dotenv.config()

const connectionString = process.env.DATABASE_URL
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  // 1. Create Super Admin User
  const saEmail = "super@admin.com"
  const saPassword = "admin123"
  const hashedSAPassword = await bcrypt.hash(saPassword, 10)

  const superAdmin = await prisma.user.upsert({
    where: { email: saEmail },
    update: {
      role: "SUPER_ADMIN",
      password: hashedSAPassword,
    },
    create: {
      email: saEmail,
      password: hashedSAPassword,
      name: "Süper Admin",
      role: "SUPER_ADMIN",
    },
  })
  console.log(`Super admin created/updated: ${superAdmin.email}`)

  // 2. Create Default Subscription Plans
  const plans = [
    {
      name: "Basic",
      price: 0,
      companyLimit: 1,
      personnelLimit: 50,
      reconciliationLimit: 100,
      features: JSON.stringify(["Personel Sicil", "Puantaj", "Mutabakat (100 adet/ay)"]),
      isActive: true,
    },
    {
      name: "Pro",
      price: 499,
      companyLimit: 5,
      personnelLimit: 250,
      reconciliationLimit: 1000,
      features: JSON.stringify(["Basic özelliklerin tamamı", "Gelişmiş Raporlama", "Maaş Haczi Yönetimi", "Mutabakat (1000 adet/ay)", "WhatsApp Entegrasyonu", "Akıllı Karşılaştırma"]),
      isActive: true,
    },
    {
      name: "Enterprise",
      price: 999,
      companyLimit: 20,
      personnelLimit: 1000,
      reconciliationLimit: 10000,
      features: JSON.stringify(["Tüm özellikler sınırsız", "Özel Destek", "API Erişimi", "WhatsApp Entegrasyonu", "Akıllı Karşılaştırma", "ERP Entegrasyonu"]),
      isActive: true,
    }
  ]

  for (const p of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { name: p.name },
      update: p,
      create: p,
    })
    console.log(`Subscription plan created/updated: ${p.name}`)
  }

  // 3. Create Document Templates
  const templates = [
    {
      name: "Haciz Yazısı Cevabı",
      type: "SALARY_ATTACHMENT",
      content: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2 style="text-align: center;">MAAŞ HACZİ CEVABI</h2>
          <p><strong>T.C. [İCRA DAİRESİ]</strong></p>
          <p><strong>DOSYA NO: [DOSYA NO]</strong></p>
          <br/>
          <p>Dairenizden gönderilen maaş haciz yazısı şirketimize tebliğ edilmiştir.</p>
          <p>Söz konusu dosyada borçlu olarak görünen <strong>[PERSONEL ADI]</strong> (TC: [PERSONEL TC]) isimli çalışanımızın maaşından 1/4 oranında haciz kesintisi yapılmaya başlanmıştır.</p>
          <p>İlk kesinti [TARİH] tarihinde yapılacak olup dosyaya gönderilecektir.</p>
          <br/>
          <div style="text-align: right;">
            <p><strong>[FİRMA ADI]</strong></p>
            <p>Yetkili İmza / Kaşe</p>
          </div>
        </div>
      `,
      description: "İcra dairesine verilen standart maaş haczi cevabı."
    },
    {
      name: "Haciz Yazısı İtiraz",
      type: "SALARY_ATTACHMENT",
      content: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2 style="text-align: center;">MAAŞ HACZİNE İTİRAZ</h2>
          <p><strong>T.C. [İCRA DAİRESİ]</strong></p>
          <p><strong>DOSYA NO: [DOSYA NO]</strong></p>
          <br/>
          <p>Dairenizce gönderilen maaş haciz müzekkeresi şirketimize tebliğ edilmiştir.</p>
          <p>Yapılan kayıtlarda yapılan incelemede, <strong>[PERSONEL ADI]</strong> (TC: [PERSONEL TC]) isimli şahsın şirketimiz bünyesinde herhangi bir kaydı veya çalışması bulunmamaktadır.</p>
          <p>Bu nedenle maaş haczine itiraz eder, gereğinin yapılmasını arz ederiz.</p>
          <br/>
          <div style="text-align: right;">
            <p><strong>[FİRMA ADI]</strong></p>
            <p>Yetkili İmza / Kaşe</p>
          </div>
        </div>
      `,
      description: "Personelin şirket bünyesinde olmaması durumunda verilen itiraz dilekçesi."
    },
    {
      name: "Haciz Yazısı Sıraya Alma",
      type: "SALARY_ATTACHMENT",
      content: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2 style="text-align: center;">MAAŞ HACZİ SIRAYA ALMA BİLGİSİ</h2>
          <p><strong>T.C. [İCRA DAİRESİ]</strong></p>
          <p><strong>DOSYA NO: [DOSYA NO]</strong></p>
          <br/>
          <p>Dairenizce gönderilen maaş haciz müzekkeresi şirketimize tebliğ edilmiştir.</p>
          <p>Borçlu <strong>[PERSONEL ADI]</strong> (TC: [PERSONEL TC])'nin maaşında halihazırda başka dosyalar nedeniyle haciz kesintileri devam etmektedir.</p>
          <p>Müzekkerenizdeki haciz talebi [SIRALAMA]. sıraya alınmış olup, önceki hacizler bittiğinde kesintiye başlanacaktır.</p>
          <br/>
          <div style="text-align: right;">
            <p><strong>[FİRMA ADI]</strong></p>
            <p>Yetkili İmza / Kaşe</p>
          </div>
        </div>
      `,
      description: "Maaşta başka hacizler varsa verilen sıraya alma cevabı."
    },
    {
      name: "Yıllık İzin Talep Dilekçesi",
      type: "ANNUAL_LEAVE",
      content: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 40px;">
          <h2 style="text-align: center; text-decoration: underline; margin-bottom: 30px;">YILLIK İZİN TALEP DİLEKÇESİ</h2>
          
          <p style="text-align: right; font-weight: bold; margin-bottom: 40px;">............................................................ MÜDÜRLÜĞÜ'NE</p>
          
          <p style="margin-bottom: 20px;"><strong>[SUBE_ADRESI]</strong> adresinde kurulu işyerinizde</p>
          
          <p style="margin-bottom: 20px;"><strong>[PERSONEL TC]</strong> T.C Kimlik nosu <strong>[PERSONEL ADI]</strong> ile çalışan işçilerinizdenim. <strong>[YIL]</strong> yılına ait yıllık ücretli iznimin <strong>[IZIN_BASLANGIC]</strong> ve <strong>[IZIN_BITIS]</strong> tarihleri arasında <strong>[IZIN_GUN]</strong> günlük kısmını kullanmak istiyorum,</p>
          
          <p style="margin-bottom: 40px;">Gereğinin yapılmasını arz ederim.</p>
          
          <p style="margin-bottom: 10px;">Saygılarımla,</p>
          
          <div style="margin-bottom: 40px;">
            <p>Adı Soyadı: <strong>[PERSONEL ADI]</strong></p>
            <p>İmza-Tarih: [BUGUNUN_TARIHI]</p>
          </div>
          
          <div style="border-top: 1px solid #000; padding-top: 20px;">
            <p><strong>İzin Çıkış Tarihi :</strong> [IZIN_BASLANGIC]</p>
            <p><strong>İzin Dönüş Tarihi :</strong> [IZIN_DONUS]</p>
            <p><strong>Yol İzni (Ücretsiz) :</strong> [YOL_IZNI]</p>
            <p style="margin-top: 20px;"><strong>İzin Kullanacağım Adres :</strong> [PERSONEL_ADRESI]</p>
            <p><strong>Telefon :</strong> [PERSONEL_TELEFON]</p>
          </div>
        </div>
      `,
      description: "Personel tarafından doldurulan yıllık izin talep dilekçesi."
    },
    {
      name: "Yıllık Ücretli İzin Çizelgesi",
      type: "ANNUAL_LEAVE",
      content: `
        <div style="font-family: Arial, sans-serif; line-height: 1.2; width: 100%; padding: 20px;">
          <h2 style="text-align: center; margin-bottom: 20px;">YILLIK ÜCRETLİ İZİN CETVELİ</h2>
          
          <div style="margin-bottom: 10px;">
            <p><u>Çalışanın :</u></p>
            <p>Adı Soyadı : <strong>[PERSONEL ADI]</strong> &nbsp;&nbsp;&nbsp; TC No : <strong>[PERSONEL TC]</strong></p>
            <p>İşe Giriş Tarihi : .... / .... / ....</p>
          </div>
          
          <table style="width: 100%; border-collapse: collapse; font-size: 10px; text-align: center;">
            <thead>
              <tr>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">YILLAR</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">Bir yıl önceki izin hakkını iktisap ettiği tarih</th>
                <th colspan="6" style="border: 1px solid black; padding: 5px;">Bir yıllık çalışma süresi bakımından kesilmeler</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">İzne Hak kazandığı tarih</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">İşyerindeki kıdemi</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">İzin Süresi</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">Yol İzni</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">İzne başlangıç tarihi</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">İzinden dönüş tarihi</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">Düşünceler</th>
                <th rowspan="2" style="border: 1px solid black; padding: 5px;">Çalışanın İmzası</th>
              </tr>
              <tr>
                <th style="border: 1px solid black; padding: 5px;">Hastalık Gün</th>
                <th style="border: 1px solid black; padding: 5px;">Askerlik Gün</th>
                <th style="border: 1px solid black; padding: 5px;">Mücbir Sebep Gün</th>
                <th style="border: 1px solid black; padding: 5px;">Devamsızlık</th>
                <th style="border: 1px solid black; padding: 5px;">Hizmet Kesilmesi</th>
                <th style="border: 1px solid black; padding: 5px;">Diğer Sebeplerle kesilen Gün</th>
              </tr>
            </thead>
            <tbody>
              <tr style="height: 25px;">
                <td style="border: 1px solid black;">[YIL]</td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;">[IZIN_GUN]</td>
                <td style="border: 1px solid black;">[YOL_IZNI]</td>
                <td style="border: 1px solid black;">[IZIN_BASLANGIC]</td>
                <td style="border: 1px solid black;">[IZIN_BITIS]</td>
                <td style="border: 1px solid black;"></td>
                <td style="border: 1px solid black;"></td>
              </tr>
              ${Array(9).fill(0).map(() => `
                <tr style="height: 25px;">
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                  <td style="border: 1px solid black;"></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <p style="font-size: 10px; margin-top: 15px;"><strong>NOT:</strong> İlk defa yıllık ücretli izin hakkından faydalandırılanlar için (Bir yıl önceki izin hakkını iktisap ettiği tarih) sütunu boş bırakılacaktır.</p>
        </div>
      `,
      description: "Personelin yıllık izin hak edişlerini ve kullanımlarını gösteren çizelge."
    }
  ];

  for (const t of templates) {
    const existing = await prisma.documentTemplate.findFirst({
      where: { name: t.name, companyId: null }
    });

    if (existing) {
      await prisma.documentTemplate.update({
        where: { id: existing.id },
        data: t
      });
      console.log(`Updated template: ${t.name}`);
    } else {
      const result = await prisma.documentTemplate.create({
        data: t
      });
      console.log(`Created template: ${result.name}`);
    }
  }

  // 4. Create System Parameters (Calculation constants)
  const systemParams = [
    {
      key: "GELIR_VERGISI_DILIMLERI_NORMAL_2025",
      value: JSON.stringify([
        { limit: 158000, rate: 0.15, base: 0 },
        { limit: 330000, rate: 0.20, base: 23700 },
        { limit: 800000, rate: 0.27, base: 58100 },
        { limit: 4300000, rate: 0.35, base: 185000 },
        { limit: null, rate: 0.40, base: 1410000 },
      ]),
      description: "2025 yılı gelir vergisi dilimleri (Normal/Ücret Dışı)",
      category: "Calculations"
    },
    {
      key: "GELIR_VERGISI_DILIMLERI_UCRETLI_2025",
      value: JSON.stringify([
        { limit: 158000, rate: 0.15, base: 0 },
        { limit: 330000, rate: 0.20, base: 23700 },
        { limit: 1200000, rate: 0.27, base: 58100 },
        { limit: 4300000, rate: 0.35, base: 293000 },
        { limit: null, rate: 0.40, base: 1378000 },
      ]),
      description: "2025 yılı gelir vergisi dilimleri (Ücretli)",
      category: "Calculations"
    },
    {
      key: "GELIR_VERGISI_DILIMLERI_NORMAL_2026",
      value: JSON.stringify([
        { limit: 158000, rate: 0.15, base: 0 },
        { limit: 330000, rate: 0.20, base: 23700 },
        { limit: 800000, rate: 0.27, base: 58100 },
        { limit: 4300000, rate: 0.35, base: 185000 },
        { limit: null, rate: 0.40, base: 1410000 },
      ]),
      description: "2026 yılı gelir vergisi dilimleri (Tahmini - Normal)",
      category: "Calculations"
    },
    {
      key: "GELIR_VERGISI_DILIMLERI_UCRETLI_2026",
      value: JSON.stringify([
        { limit: 158000, rate: 0.15, base: 0 },
        { limit: 330000, rate: 0.20, base: 23700 },
        { limit: 1200000, rate: 0.27, base: 58100 },
        { limit: 4300000, rate: 0.35, base: 293000 },
        { limit: null, rate: 0.40, base: 1378000 },
      ]),
      description: "2026 yılı gelir vergisi dilimleri (Tahmini - Ücretli)",
      category: "Calculations"
    },
    {
      key: "KIDEM_TAVANI",
      value: JSON.stringify(41828.42),
      description: "2025/1 Dönemi Kıdem Tazminatı Tavanı",
      category: "Calculations"
    },
    {
      key: "ASGARI_UCRET_NET",
      value: JSON.stringify(22104.68),
      description: "2025 Yılı Net Asgari Ücret",
      category: "Calculations"
    },
    {
      key: "KDV_RATES",
      value: JSON.stringify([1, 10, 20]),
      description: "Sistem genelinde kullanılan KDV oranları (%)",
      category: "Calculations"
    },
    {
      key: "TEVKIFAT_RATES",
      value: JSON.stringify([
        { label: "2/10", value: 0.2, description: "Yük Taşımacılığı Hizmeti" },
        { label: "3/10", value: 0.3, description: "Ticari Reklam Hizmetleri" },
        { label: "4/10", value: 0.4, description: "Yapım İşleri ve Bunlarla Birlikte İfa Edilen Mühendislik-Mimarlık ve Etüt-Proje Hizmetleri" },
        { label: "5/10", value: 0.5, description: "Servis Taşımacılığı, Yemek Servis ve Organizasyon Hizmetleri, Demir-Çelik Ürünleri" },
        { label: "7/10", value: 0.7, description: "Makine, Teçhizat, Demirbaş ve Taşıtlara Ait Bakım-Onarım, Fason Tekstil İşleri" },
        { label: "9/10", value: 0.9, description: "Temizlik, Güvenlik, İşgücü Temin, Yapı Denetim, Danışmanlık ve Denetim Hizmetleri" },
        { label: "10/10", value: 1.0, description: "Tam Tevkifat (Kiralama, Reklam, Serbest Meslek, Tebliğde Belirtilen Diğer İşlemler)" },
      ]),
      description: "KDV tevkifat oranları ve açıklamaları (2026 Güncel)",
      category: "Calculations"
    },
    {
      key: "TEVKIFAT_LIMIT",
      value: JSON.stringify(12000),
      description: "2026 Yılı KDV Tevkifat Sınırı (KDV Dahil TL)",
      category: "Calculations"
    },
    {
      key: "REKLAM_STOPAJ_RATE",
      value: JSON.stringify(15),
      description: "Yurtdışı reklam ödemeleri stopaj oranı (%)",
      category: "Calculations"
    },
    {
      key: "POLICE_TUR_LISTESI",
      value: JSON.stringify(["Ticari Araç", "Binek Araç", "Konut", "İşyeri", "Sağlık", "Diğer"]),
      description: "Sigorta poliçesi türleri listesi",
      category: "Calculations"
    },
    {
      key: "AKARYAKIT_GIDER_ORANI",
      value: JSON.stringify(70),
      description: "Binek araç akaryakıt gideri indirilebilirlik oranı (%)",
      category: "Calculations"
    },
    {
      key: "YILLIK_IZIN_HAKLARI",
      value: JSON.stringify([
        { minYear: 1, maxYear: 5, days: 14 },
        { minYear: 5, maxYear: 15, days: 20 },
        { minYear: 15, maxYear: null, days: 26 },
      ]),
      description: "Kıdem süresine göre yıllık izin hakları",
      category: "Calculations"
    },
    {
      key: "MAAS_HACZI_ORANI",
      value: JSON.stringify(25),
      description: "Maaş haczi kesinti oranı (%)",
      category: "Calculations"
    },

  ];

  for (const sp of systemParams) {
    await prisma.systemParameter.upsert({
      where: { key: sp.key },
      update: {
        value: sp.value,
        description: sp.description,
        category: sp.category,
      },
      create: {
        key: sp.key,
        value: sp.value,
        description: sp.description,
        category: sp.category,
      },
    });
    console.log(`System parameter created/updated: ${sp.key}`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
