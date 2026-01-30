import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    /*
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    */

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

    const results = [];
    for (const t of templates) {
      const existing = await prisma.documentTemplate.findFirst({
        where: { name: t.name, companyId: null }
      });
      
      if (!existing) {
        const result = await prisma.documentTemplate.create({
          data: t,
        });
        results.push(result);
      } else {
        results.push({ message: "Already exists", name: t.name });
      }
    }

    // Add E-Fatura Özel Matrah codes to SystemParameters
    const ozelMatrahCodes = [
      { code: "801", name: "Milli Piyango, Spor Toto..." },
      { code: "802", name: "At Yarışları ve Diğer Mü..." },
      { code: "803", name: "Profesyonel Sanatçıların..." },
      { code: "804", name: "Gümrük Depolarında ve Mü..." },
      { code: "805", name: "Altından Mamül veya Altı..." },
      { code: "806", name: "Tütün Mamülleri" },
      { code: "807", name: "Muzır Neşriyat Kapsamınd..." },
      { code: "808", name: "Gümüşten Mamul veya Gümü..." },
      { code: "809", name: "Belediyeler Tarafından Y..." },
      { code: "810", name: "Ön Ödemeli Elektronik Ha..." },
      { code: "811", name: "TŞOF Tarafından Araç Pla..." },
      { code: "812", name: "KDV Uygulanmadan Alınan ..." },
    ];

    await prisma.systemParameter.upsert({
      where: { key: "E_FATURA_OZEL_MATRAH_CODES" },
      update: {
        value: JSON.stringify(ozelMatrahCodes),
        description: "E-Fatura Özel Matrah Kodları Listesi",
        category: "E-Fatura"
      },
      create: {
        key: "E_FATURA_OZEL_MATRAH_CODES",
        value: JSON.stringify(ozelMatrahCodes),
        description: "E-Fatura Özel Matrah Kodları Listesi",
        category: "E-Fatura"
      },
    });

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("SEED ERROR:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : String(error) 
    }, { status: 500 });
  }
}
