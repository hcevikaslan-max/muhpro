import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";
import { checkUsageLimit } from "@/lib/usage";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;

    const where: any = {};
    if (companyId) {
      where.companyId = companyId;
    } else {
      // Fetch all companies user belongs to
      // If user is SUPER_ADMIN, allow fetching all personnel without company restriction
      if (session.user.role !== "SUPER_ADMIN") {
        const userCompanies = await prisma.companyUser.findMany({
          where: { userId: session.user.id },
          select: { companyId: true }
        });
        const companyIds = userCompanies.map(uc => uc.companyId);
        
        if (companyIds.length === 0) {
          return NextResponse.json([]);
        }
        
        where.companyId = { in: companyIds };
      }
    }

    const personnel = await prisma.personnel.findMany({
      where,
      include: {
        company: {
          select: {
            name: true,
            companyCode: true
          }
        }
      },
      orderBy: { name: "asc" },
    });

    // Serialize Decimal fields to numbers for JSON safety
    const serializedPersonnel = personnel.map(p => ({
      ...p,
      salary: p.salary ? Number(p.salary) : null,
    }));

    return NextResponse.json(serializedPersonnel);
  } catch (error) {
    console.error("Personnel fetch error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let companyId = session.user.activeCompanyId;

    if (!companyId) {
      if ((session.user as any).role === "SUPER_ADMIN") {
        // SUPER_ADMIN might be testing, let's try to find a company they are owner of
        const ownerCompany = await prisma.companyUser.findFirst({
          where: { userId: session.user.id, role: "OWNER" },
          select: { companyId: true }
        });
        
        if (ownerCompany) {
          companyId = ownerCompany.companyId;
          // Temporarily set active company if not set
           await prisma.user.update({
             where: { id: session.user.id },
             data: { activeCompanyId: companyId }
           });
        } else {
             return NextResponse.json({ error: "Aktif şirket bulunamadı ve yönetici olduğunuz şirket yok." }, { status: 400 });
        }
      } else {
          return NextResponse.json({ error: "Aktif şirket bulunamadı" }, { status: 400 });
      }
    }

    // Limit kontrolü
    const usage = await checkUsageLimit(companyId, "PERSONNEL");
    if (!usage.allowed) {
      return NextResponse.json({ error: usage.message }, { status: 403 });
    }

    const parseSalary = (val: any) => {
      if (val === undefined || val === null || val === "") return null;
      let strVal = val.toString().trim();
      // Remove currency symbols (TL, €, $, etc.) and extra spaces
      strVal = strVal.replace(/[^\d,.-]/g, "");
      
      if (strVal === "") return null;

      // Handle European/Turkish format (1.234,56) vs US format (1,234.56)
      if (strVal.includes(".") && strVal.includes(",")) {
        // If both exist, assume dot is thousands separator and comma is decimal
        strVal = strVal.replace(/\./g, "").replace(",", ".");
      } else if (strVal.includes(",")) {
        // If only comma exists, check if it looks like a decimal separator
        const parts = strVal.split(",");
        if (parts[parts.length - 1].length <= 2) {
          strVal = strVal.replace(",", ".");
        } else {
          // Probably thousands separator (e.g. 1,000)
          strVal = strVal.replace(",", "");
        }
      }
      const parsed = parseFloat(strVal);
      return isNaN(parsed) ? null : parsed;
    };

    const parseDate = (val: any) => {
      if (!val || val === "") return null;
      
      // Handle Excel numeric dates
      if (typeof val === "number") {
        try {
          // Excel dates are days since 1899-12-30 (usually)
          // 25569 is the offset for 1970-01-01
          const date = new Date(Math.round((val - 25569) * 86400 * 1000));
          return isNaN(date.getTime()) ? null : date;
        } catch (e) {
          return null;
        }
      }

      let dateStr = val.toString().trim();
      
      // Try parsing common formats
      // 1. DD.MM.YYYY
      const dotMatch = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      if (dotMatch) {
        const [_, d, m, y] = dotMatch;
        const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        return isNaN(date.getTime()) ? null : date;
      }

      // 2. DD/MM/YYYY
      const slashMatch = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (slashMatch) {
        const [_, d, m, y] = slashMatch;
        const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        return isNaN(date.getTime()) ? null : date;
      }

      // 3. YYYY-MM-DD (ISO)
      const isoMatch = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoMatch) {
        const [_, y, m, d] = isoMatch;
        const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        return isNaN(date.getTime()) ? null : date;
      }

      // 4. Default JS Date parsing
      const date = new Date(dateStr);
      return isNaN(date.getTime()) ? null : date;
    };

    const body = await req.json();
    
    // Check if it's a single record or an array (bulk import)
    if (body.personnel && Array.isArray(body.personnel)) {
      const { personnel } = body;
      
      // Get all companies the user has access to for matching
      const userCompanies = await prisma.companyUser.findMany({
        where: { userId: session.user.id },
        include: { company: true }
      });
      const companies = userCompanies.map(uc => uc.company);
      
      // Process dates and decimals for bulk import
      const processedPersonnel = personnel.map((p: any) => {
        // Find name from various possible column names
        const name = p["Ad Soyad"] || p["Adı Soyadı"] || p["İsim Soyisim"] || p["Personel Adı"] || p.name || p["AD SOYAD"] || "İsimsiz";
        
        // Find company code from various possible column names
        const rowCompanyCode = (p["Firma Kodu"] || p["FİRMA KODU"] || p["Firma"] || p["FİRMA"] || p.companyCode || "").toString().trim();
        
        // Determine the correct companyId for this record
        let targetCompanyId = companyId; // Default to active company
        
        if (rowCompanyCode) {
          // Try to match with user's companies by code or name
          const matchedCompany = companies.find(c => 
            (c.companyCode && c.companyCode.toLowerCase() === rowCompanyCode.toLowerCase()) ||
            (c.name.toLowerCase() === rowCompanyCode.toLowerCase())
          );
          
          if (matchedCompany) {
            targetCompanyId = matchedCompany.id;
          }
        }

        return {
          externalId: p.ID?.toString() || p["Sicil No"]?.toString() || p["SİCİL NO"]?.toString() || p.externalId?.toString() || null,
          name: name.toString().trim(),
          tcNo: p["TC Kimlik No"]?.toString() || p["TCKN"]?.toString() || p["T.C. KİMLİK NO"]?.toString() || p.tcNo?.toString() || null,
          gender: p["Cinsiyet"] || p["CİNSİYET"] || p.gender || null,
          companyCode: rowCompanyCode || null,
          branchCode: p["Şube Kodu"]?.toString() || p["ŞUBE KODU"]?.toString() || p.branchCode?.toString() || null,
          accountNo: p["Hesap No"]?.toString() || p["HESAP NO"]?.toString() || p.accountNo?.toString() || null,
          iban: p["IBAN"]?.toString() || p["İBAN"]?.toString() || p.iban?.toString() || null,
          bank: p["Banka"] || p["BANKA"] || p.bank || null,
          startDate: parseDate(p["Giriş Tarihi"] || p["İşe Giriş Tarihi"] || p["İşe Giriş Tar"] || p["GİRİŞ TARİHİ"] || p.startDate),
          endDate: parseDate(p["Çıkış Tarihi"] || p["İşten Çıkış Tarihi"] || p["ÇIKIŞ TARİHİ"] || p.endDate),
          phone: p["Telefon"]?.toString() || p["GSM"]?.toString() || p["TELEFON"]?.toString() || p.phone?.toString() || null,
          email: p["Email"] || p["E-posta"] || p["EMAİL"] || p.email || null,
          branchName: p["Şube"] || p["Şube Adı"] || p["ŞUBE"] || p.branchName || null,
          department: p["Departman"] || p["Bölüm"] || p["DEPARTMAN"] || p.department || null,
          position: p["Görev"] || p["Unvan"] || p["GÖREV"] || p.position || null,
          salary: parseSalary(p["Maaş"] || p["Net Maaş"] || p["Brüt Maaş"] || p["MAAŞ"] || p.salary),
          fatherName: p["Baba Adı"] || p["BABA ADI"] || p.fatherName || null,
          birthPlace: p["Doğum Yeri"] || p["DOĞUM YERİ"] || p.birthPlace || null,
          education: p["Tahsili"] || p["Öğrenim Durumu"] || p["TAHSİLİ"] || p.education || null,
          address: p["Adres"] || p["ADRES"] || p.address || null,
          city: p["İl"] || p["Şehir"] || p["İL"] || p.city || null,
          district: p["İlçe"] || p["İLÇE"] || p.district || null,
          contractDate: parseDate(p["Sözleşme Tarihi"] || p["SÖZLEŞME TARİHİ"] || p.contractDate),
          militaryStatus: p["Askerlik"] || p["Askerlik Durumu"] || p["ASKERLİK"] || p.militaryStatus || null,
          maritalStatus: p["Medeni Durum"] || p["MEDENİ DURUM"] || p.maritalStatus || null,
          companyId: targetCompanyId,
        };
      });

      // Filter out records where name is missing or effectively empty
      const validPersonnel = processedPersonnel.filter((p: any) => p.name && p.name !== "İsimsiz");

      if (validPersonnel.length === 0) {
        return NextResponse.json({ error: "İçe aktarılacak geçerli kayıt bulunamadı. Lütfen sütun başlıklarını kontrol edin." }, { status: 400 });
      }

      // Batch create using createMany
      // We insert in chunks of 100 to avoid potential database limits or timeouts
      const chunkSize = 100;
      let totalCreated = 0;
      const errors: string[] = [];
      
      for (let i = 0; i < validPersonnel.length; i += chunkSize) {
        const chunk = validPersonnel.slice(i, i + chunkSize);
        try {
          const result = await prisma.personnel.createMany({
            data: chunk,
            skipDuplicates: true,
          });
          totalCreated += result.count;
        } catch (chunkError) {
          console.error(`Error importing chunk starting at ${i}:`, chunkError);
          const errorMessage = chunkError instanceof Error ? chunkError.message : "Bilinmeyen veritabanı hatası";
          errors.push(`Satır ${i + 1} ile ${Math.min(i + chunkSize, validPersonnel.length)} arası aktarılamadı: ${errorMessage}`);
        }
      }

      // Audit Log for bulk import
      await createLog({
        userId: session.user.id,
        companyId,
        module: "PERSONNEL",
        action: "CREATE",
        description: `${totalCreated} personel toplu olarak içe aktarıldı.`,
        userAgent: req.headers.get("user-agent") || undefined,
      });

      return NextResponse.json({ 
        success: true, 
        count: totalCreated,
        total: validPersonnel.length,
        errors: errors.length > 0 ? errors : undefined
      });
    } else {
      // Single record addition
      const { 
        id, 
        createdAt, 
        updatedAt, 
        company, 
        salaryAttachments, 
        password,
        ...p 
      } = body;
      
      if (!p.name) {
        return NextResponse.json({ error: "İsim soyisim zorunludur" }, { status: 400 });
      }

    // Convert dates if they exist using standardized helper
    try {
      if (p.startDate) p.startDate = parseDate(p.startDate);
      if (p.endDate) p.endDate = parseDate(p.endDate);
      if (p.contractDate) p.contractDate = parseDate(p.contractDate);
    } catch (e) {
      console.error("Date conversion error:", e);
    }
    
    // Convert salary using standardized helper
    p.salary = parseSalary(p.salary);

    console.log("Creating personnel with data:", { ...p, companyId });

    const created = await prisma.personnel.create({
      data: {
        ...p,
        companyId,
      }
    });

      // Audit Log
      await createLog({
        userId: session.user.id,
        companyId,
        module: "PERSONNEL",
        action: "CREATE",
        recordId: created.id,
        newValue: created,
        description: `${created.name} isimli personel eklendi.`,
        userAgent: req.headers.get("user-agent") || undefined,
      });

      // Serialize Decimal fields for response
      const serializedCreated = {
        ...created,
        salary: created.salary ? Number(created.salary) : null,
      };

      return NextResponse.json(serializedCreated);
    }
  } catch (error) {
    console.error("Personnel import error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let companyId = session.user.activeCompanyId;
    if (!companyId) {
      if ((session.user as any).role === "SUPER_ADMIN") {
        const ownerCompany = await prisma.companyUser.findFirst({
          where: { userId: session.user.id, role: "OWNER" },
          select: { companyId: true }
        });
        if (ownerCompany) {
          companyId = ownerCompany.companyId;
          await prisma.user.update({
            where: { id: session.user.id },
            data: { activeCompanyId: companyId }
          });
        } else {
          return NextResponse.json({ error: "Aktif şirket bulunamadı" }, { status: 400 });
        }
      } else {
        return NextResponse.json({ error: "Aktif şirket bulunamadı" }, { status: 400 });
      }
    }

    // Bulk delete (original behavior)
    await prisma.personnel.deleteMany({
      where: { companyId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Personnel bulk delete error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
