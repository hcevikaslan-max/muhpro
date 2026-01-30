const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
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
    }
  ];

  for (const template of templates) {
    const existing = await prisma.documentTemplate.findFirst({
      where: { name: template.name, companyId: null }
    });
    
    if (!existing) {
      await prisma.documentTemplate.create({
        data: template,
      });
      console.log(`Template created: ${template.name}`);
    } else {
      console.log(`Template already exists: ${template.name}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
