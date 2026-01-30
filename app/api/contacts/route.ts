import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

interface ExcelContact {
  Ad?: string;
  Name?: string;
  "Cari Adı"?: string;
  Email?: string;
  Eposta?: string;
  Telefon?: string;
  Phone?: string;
  VergiNo?: string;
  "Vergi Numarası"?: string;
  VergiDairesi?: string;
  "Vergi Dairesi"?: string;
  Sehir?: string;
  City?: string;
  "İl"?: string;
  Ilce?: string;
  District?: string;
  "İlçe"?: string;
  Adres?: string;
  Address?: string;
  Tip?: string;
  Type?: string;
  "İlgili Kişi"?: string;
  ContactPerson?: string;
  Vade?: number | string;
  PaymentTerm?: number | string;
  Risk?: number | string;
  RiskLimit?: number | string;
  KDV?: number | string;
  DefaultKdv?: number | string;
  Notlar?: string;
  Notes?: string;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const companyId = session.user.activeCompanyId;

    if (!companyId) {
      return NextResponse.json({ error: "Aktif şirket seçilmemiş" }, { status: 400 });
    }

    // Helper to parse amount safely
    const parseAmount = (val: any): number | null => {
      if (val === undefined || val === null || val === "") return null;
      if (typeof val === 'number') return isNaN(val) ? null : val;
      
      let strVal = val.toString().trim();
      strVal = strVal.replace(/[^\d,.-]/g, "");
      if (strVal === "") return null;
      
      if (strVal.includes(".") && strVal.includes(",")) {
        strVal = strVal.replace(/\./g, "").replace(",", ".");
      } else if (strVal.includes(",")) {
        const parts = strVal.split(",");
        if (parts[parts.length - 1].length <= 2) {
          strVal = strVal.replace(",", ".");
        } else {
          strVal = strVal.replace(",", "");
        }
      }
      const parsed = parseFloat(strVal);
      return isNaN(parsed) ? null : parsed;
    };

    // Helper to format phone number
    const formatPhone = (phone: any): string | null => {
      if (!phone) return null;
      let cleaned = String(phone).replace(/\D/g, ""); // Only digits
      if (cleaned === "") return null;
      
      // If it's 10 digits and starts with 5, prepend 0
      if (cleaned.length === 10 && cleaned.startsWith("5")) {
        cleaned = "0" + cleaned;
      }
      
      return cleaned;
    };

    // Helper to parse integer safely
    const parseSafeInt = (val: any): number | null => {
      if (val === undefined || val === null || val === "") return null;
      const parsed = parseInt(val.toString());
      return isNaN(parsed) ? null : parsed;
    };

    // Single contact creation
    if (body.name && !Array.isArray(body.contacts)) {
      const taxNumber = body.taxNumber ? String(body.taxNumber).trim() : null;
      
      // Check for existing contact
      const existing = await prisma.contact.findFirst({
        where: {
          companyId,
          OR: [
            { taxNumber: taxNumber && taxNumber !== "" ? taxNumber : undefined },
            { name: body.name.trim() }
          ].filter(condition => condition !== undefined)
        }
      });

      const contactData = {
        name: body.name.trim(),
        email: body.email || null,
        phone: formatPhone(body.phone),
        taxNumber: taxNumber,
        taxOffice: body.taxOffice || null,
        city: body.city || null,
        district: body.district || null,
        address: body.address || null,
        type: body.type || "Müşteri",
        contactPerson: body.contactPerson || null,
        paymentTerm: parseSafeInt(body.paymentTerm),
        riskLimit: parseAmount(body.riskLimit),
        defaultKdv: parseSafeInt(body.defaultKdv),
        notes: body.notes || null,
        cIskonto1: parseAmount(body.cIskonto1),
        cIskonto2: parseAmount(body.cIskonto2),
        cIskonto3: parseAmount(body.cIskonto3),
        cIskonto4: parseAmount(body.cIskonto4),
        cIskonto5: parseAmount(body.cIskonto5),
        companyId: companyId,
      };

      let contact;
      if (existing) {
        contact = await prisma.contact.update({
          where: { id: existing.id },
          data: contactData,
        });
      } else {
        contact = await prisma.contact.create({
          data: contactData,
        });
      }

      await createLog({
        userId: session.user.id,
        companyId,
        module: "CONTACT",
        action: existing ? "UPDATE" : "CREATE",
        recordId: contact.id,
        description: `${contact.name} rehberde ${existing ? 'güncellendi' : 'eklendi'}.`,
        oldValue: existing || undefined,
        newValue: contact
      });

      return NextResponse.json({
        ...contact,
        riskLimit: contact.riskLimit ? Number(contact.riskLimit) : null,
      });
    }

    // Bulk upload / Integration with Upsert logic
    const { contacts } = body as { contacts: ExcelContact[] };

    if (!contacts || !Array.isArray(contacts)) {
      return NextResponse.json({ error: "Geçersiz veri formatı" }, { status: 400 });
    }

    if (contacts.length === 0) {
      return NextResponse.json({ success: true, count: 0 });
    }

    // Fetch existing contacts for this company to perform upsert check
    const existingContacts = await prisma.contact.findMany({
      where: { companyId },
    });

    const results = {
      created: 0,
      updated: 0,
      errors: 0
    };

    const contactMapByTax = new Map();
    const contactMapByName = new Map();

    existingContacts.forEach(c => {
      if (c.taxNumber && c.taxNumber.trim() !== "") contactMapByTax.set(c.taxNumber.trim(), c);
      contactMapByName.set(c.name.trim().toLowerCase(), c);
    });

    const operations = [];

    for (const contact of contacts) {
      const taxNo = contact.VergiNo || contact["Vergi Numarası"] || contact["Vergi No"];
      const taxNoStr = taxNo ? String(taxNo).trim() : null;
      const name = contact.Ad || contact.Name || contact["Cari Adı"] || "Adsız";
      const nameKey = name.trim().toLowerCase();
      
      const taxOffice = contact.VergiDairesi || contact["Vergi Dairesi"];
      const email = contact.Email || contact.Eposta;
      const phone = contact.Telefon || contact.Phone;
      
      const riskLimit = parseAmount(contact.Risk || contact.RiskLimit || contact["Risk Limiti"]);
      
      const contactData = {
        name: name.trim(),
        email: email || null,
        phone: formatPhone(phone),
        taxNumber: taxNoStr && taxNoStr !== "" ? taxNoStr : null,
        taxOffice: taxOffice || null,
        city: contact.Sehir || contact.City || contact["İl"] || null,
        district: contact.Ilce || contact.District || contact["İlçe"] || null,
        address: contact.Adres || contact.Address || null,
        type: contact.Tip || contact.Type || "Müşteri",
        contactPerson: contact["İlgili Kişi"] || contact.ContactPerson || null,
        paymentTerm: parseSafeInt(contact.Vade || contact.PaymentTerm),
        riskLimit: riskLimit,
        defaultKdv: parseSafeInt(contact.KDV || contact.DefaultKdv),
        notes: contact.Notlar || contact.Notes || null,
        companyId: companyId,
      };

      // Find existing contact
      let existing = null;
      if (taxNoStr && taxNoStr !== "") {
        existing = contactMapByTax.get(taxNoStr);
      }
      if (!existing) {
        existing = contactMapByName.get(nameKey);
      }

      if (existing) {
        // Compare values safely
        const existingRisk = existing.riskLimit ? Number(existing.riskLimit) : null;
        
        const hasChanges = 
          existing.name !== contactData.name ||
          existing.email !== contactData.email ||
          existing.phone !== contactData.phone ||
          existing.taxNumber !== contactData.taxNumber ||
          existing.city !== contactData.city ||
          existing.address !== contactData.address ||
          existingRisk !== contactData.riskLimit;

        if (hasChanges) {
          operations.push(
            prisma.contact.update({
              where: { id: existing.id },
              data: contactData
            })
          );
          results.updated++;
        }
      } else {
        operations.push(
          prisma.contact.create({
            data: contactData
          })
        );
        results.created++;
      }
    }

    // Execute operations sequentially or in smaller controlled chunks
    // to prevent database timeout or lock issues
    for (const op of operations) {
      await op;
    }

    await createLog({
      userId: session.user.id,
      companyId,
      module: "CONTACT",
      action: "UPDATE",
      description: `${results.created} yeni kayıt eklendi, ${results.updated} kayıt güncellendi.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({ 
      success: true, 
      count: results.created + results.updated,
      created: results.created,
      updated: results.updated
    });
  } catch (error) {
    console.error("Contact operation error:", error);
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

    const companyId = session.user.activeCompanyId;

    if (!companyId) {
      return NextResponse.json({ error: "Aktif şirket seçilmemiş" }, { status: 400 });
    }

    // Check if user has permission to delete all contacts (OWNER, ADMIN, or canManageCompany)
    const companyUser = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId: session.user.id,
          companyId,
        },
      },
    });

    if (!companyUser || (companyUser.role !== "OWNER" && companyUser.role !== "ADMIN" && !companyUser.canManageCompany)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok. Sadece firma yetkilileri toplu silme yapabilir." }, { status: 403 });
    }

    // Delete all contacts for the company
    const result = await prisma.contact.deleteMany({
      where: { companyId },
    });

    await createLog({
      userId: session.user.id,
      companyId,
      module: "CONTACT",
      action: "DELETE",
      description: `Tüm rehber kayıtları silindi. (${result.count} kayıt)`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    console.error("Contacts bulk delete error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    
    const { searchParams } = new URL(req.url);
    const city = searchParams.get("city");

    const where: any = {};
    
    if (companyId) {
      where.companyId = companyId;
    } else {
      // Fetch all companies user belongs to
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

    if (city) {
      where.city = city;
    }

    const contacts = await prisma.contact.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const serializedContacts = contacts.map(c => ({
      ...c,
      riskLimit: c.riskLimit ? Number(c.riskLimit) : null,
    }));

    return NextResponse.json(serializedContacts);
  } catch (error) {
    console.error("Contacts fetch error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
