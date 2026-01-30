import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const companyIdParam = searchParams.get("companyId");
    
    // Support either year/month or explicit startDate/endDate
    const year = parseInt(searchParams.get("year") || "");
    const month = parseInt(searchParams.get("month") || "");
    
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    let companyIds: string[] = [];

    if (!companyIdParam || companyIdParam === "all") {
        // Fetch all companies user belongs to
        if (session.user.role === "SUPER_ADMIN") {
            // For SUPER_ADMIN, we don't need company filter unless specifically requested
            // But let's keep it limited to companies they might be associated with or just allow all
        } else {
            const userCompanies = await prisma.companyUser.findMany({
                where: { userId: session.user.id },
                select: { companyId: true }
            });
            companyIds = userCompanies.map(uc => uc.companyId);
            
            if (companyIds.length === 0) {
                return NextResponse.json([]);
            }
        }
    } else {
        companyIds = [companyIdParam];
    }

    let start: Date;
    let end: Date;

    if (startDateParam && endDateParam) {
        start = new Date(startDateParam);
        end = new Date(endDateParam);
        // Ensure end date covers the full day
        end.setHours(23, 59, 59, 999);
    } else if (!isNaN(year) && !isNaN(month)) {
        start = new Date(year, month - 1, 1);
        end = new Date(year, month, 0, 23, 59, 59);
    } else {
        return NextResponse.json({ error: "Missing date parameters" }, { status: 400 });
    }

    const p = prisma as any;
    // Prisma model names can be lowercase or PascalCase depending on generator settings and prisma version
    let puantajModel = p.puantaj || p.Puantaj;
    
    if (!puantajModel) {
      const availableModels = Object.keys(p).filter(k => !k.startsWith('$') && !k.startsWith('_'));
      console.error("CRITICAL: Puantaj model not found in Prisma client.");
      console.error("Available models:", availableModels);
      
      // Attempt to find model case-insensitively
      const caseInsensitiveKey = Object.keys(p).find(k => k.toLowerCase() === 'puantaj');
      if (caseInsensitiveKey) {
        console.log(`Found model using case-insensitive search: ${caseInsensitiveKey}`);
        puantajModel = p[caseInsensitiveKey];
      }
    }

    if (!puantajModel) {
      return NextResponse.json({ 
        error: "Puantaj modeli bulunamadı", 
        details: `Veritabanı istemcisinde 'puantaj' veya 'Puantaj' modeli mevcut değil.` 
      }, { status: 500 });
    }

    const where: any = {
      date: {
        gte: start,
        lte: end,
      },
    };

    if (companyIds.length > 0) {
      where.companyId = companyIds.length === 1 ? companyIds[0] : { in: companyIds };
    }

    const puantajRecords = await puantajModel.findMany({
      where,
    });

    return NextResponse.json(puantajRecords);
  } catch (error) {
    console.error("[PUANTAJ_GET]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { companyId, records } = body; // records: Array<{ personnelId, date, value, note }>

    if (!companyId || !Array.isArray(records)) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    // Permission check
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isAdmin = session.user.role === "ADMIN";
    const isOwnerOrManager = session.user.permissions?.canManageCompany || session.user.permissions?.role === "OWNER" || session.user.permissions?.role === "ADMIN";
    
    // Verify company access
    if (!isSuperAdmin) {
        if (session.user.activeCompanyId !== companyId) {
             return NextResponse.json({ error: "Company mismatch", details: `Active: ${session.user.activeCompanyId}, Target: ${companyId}` }, { status: 403 });
        }
        if (!isOwnerOrManager && !session.user.permissions?.canEdit) {
             return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
        }
    }

    // Use a transaction to update/upsert multiple records (v2)
    const p = prisma as any;
    let puantajModel = p.puantaj || p.Puantaj;
    
    if (!puantajModel) {
      const caseInsensitiveKey = Object.keys(p).find(k => k.toLowerCase() === 'puantaj');
      if (caseInsensitiveKey) {
        puantajModel = p[caseInsensitiveKey];
      }
    }

    if (!puantajModel) {
      const availableModels = Object.keys(p).filter(k => !k.startsWith('$'));
      console.error("Puantaj model not found. Available models:", availableModels);
      return NextResponse.json({ 
        error: "Puantaj modeli bulunamadı", 
        details: `Mevcut modeller: ${availableModels.join(', ')}` 
      }, { status: 500 });
    }

    // Use interactive transaction for better reliability
    try {
      await prisma.$transaction(async (tx: any) => {
        // Find the model in the transaction client
        let txPuantajModel = tx.puantaj || tx.Puantaj;
        
        if (!txPuantajModel) {
          const caseInsensitiveKey = Object.keys(tx).find(k => k.toLowerCase() === 'puantaj');
          if (caseInsensitiveKey) {
            txPuantajModel = tx[caseInsensitiveKey];
          }
        }

        if (!txPuantajModel) {
          throw new Error(`Transaction client does not have Puantaj model. Available: ${Object.keys(tx).filter(k => !k.startsWith('$')).join(', ')}`);
        }
        
        for (const record of records) {
          if (!record.personnelId || !record.date) continue;

          // Normalize date to UTC noon to avoid timezone issues and ensure consistency
          let normalizedDate: Date;
          
          if (typeof record.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.date)) {
              const [year, month, day] = record.date.split('-').map(Number);
              normalizedDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
          } else {
              const d = new Date(record.date);
              if (isNaN(d.getTime())) {
                  console.error(`Invalid date format for record:`, record);
                  continue;
              }
              normalizedDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0));
          }

          await txPuantajModel.upsert({
            where: {
              personnelId_date: {
                personnelId: record.personnelId,
                date: normalizedDate,
              },
            },
            update: {
              value: record.value,
              note: record.note,
            },
            create: {
              personnelId: record.personnelId,
              date: normalizedDate,
              value: record.value,
              note: record.note,
              companyId,
            },
          });
        }
      });
    } catch (txError: any) {
      console.error("[PUANTAJ_TRANSACTION_ERROR]", txError);
      return NextResponse.json({ 
        error: "İşlem sırasında hata oluştu", 
        details: txError.message || "Bilinmeyen işlem hatası" 
      }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PUANTAJ_POST]", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: errorMessage, details: errorMessage }, { status: 500 });
  }
}
