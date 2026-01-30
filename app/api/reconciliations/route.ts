import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";
import { checkUsageLimit } from "@/lib/usage";
import { randomBytes } from "crypto";

export async function POST(req: Request) {
  console.log("API: POST /api/reconciliations started");
  try {
    const session = await getServerSession(authOptions);


    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { 
      type, 
      period, 
      amount, 
      receiverId: contactId, 
      notes,
      attachments,
      ledgerData,
      statementData,
      comparisonData
    } = body;

    const senderId = session.user.activeCompanyId;

    if (!senderId) {
      return NextResponse.json({ error: "Aktif şirket seçilmemiş" }, { status: 400 });
    }

    // Limit kontrolü
    const usage = await checkUsageLimit(senderId, "RECONCILIATION");
    if (!usage.allowed) {
      return NextResponse.json({ error: usage.message }, { status: 403 });
    }

    // Find the contact to get its details
    const contact = await prisma.contact.findUnique({
      where: { id: contactId }
    });

    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    // Find or create a company for this contact based on tax number
    let receiverCompany = await prisma.company.findUnique({
      where: { taxNumber: contact.taxNumber || "" }
    });

    if (!receiverCompany && contact.taxNumber) {
      // Create a skeleton company if it doesn't exist
      receiverCompany = await prisma.company.create({
        data: {
          name: contact.name,
          taxNumber: contact.taxNumber,
          city: contact.city,
        }
      });
    }

    if (!receiverCompany) {
      return NextResponse.json({ error: "Could not identify receiver company" }, { status: 400 });
    }

    // Helper to parse amount
    const parseAmount = (val: any) => {
      if (val === undefined || val === null || val === "") return 0;
      let strVal = val.toString().trim();
      strVal = strVal.replace(/[^\d,.-]/g, "");
      if (strVal === "") return 0;
      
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
      return isNaN(parsed) ? 0 : parsed;
    };

    const parsedAmount = parseAmount(amount);

    const token = randomBytes(32).toString("hex");

    // Workaround for stale runtime client enum validation
    const safeType = type === "BAKIYESIZ" ? "CARI" : type;

    const reconciliation = await prisma.reconciliation.create({
      data: {
        type: safeType,
        period,
        amount: parsedAmount,
        senderId,
        receiverId: receiverCompany.id,
        notes,
        status: "PENDING",
        // token and other fields removed to support stale runtime
      },
    });

    // Manually update token, receiverEmail, JSON fields and restore BAKIYESIZ type if needed
    try {
        await prisma.$executeRaw`UPDATE "Reconciliation" SET 
            "token" = ${token},
            "attachments" = ${JSON.stringify(attachments || [])}::jsonb,
            "ledgerData" = ${JSON.stringify(ledgerData || [])}::jsonb,
            "statementData" = ${JSON.stringify(statementData || [])}::jsonb,
            "comparisonData" = ${JSON.stringify(comparisonData || {})}::jsonb
            WHERE "id" = ${reconciliation.id}`;
        
        if (contact.email) {
            await prisma.$executeRaw`UPDATE "Reconciliation" SET "receiverEmail" = ${contact.email} WHERE "id" = ${reconciliation.id}`;
        }
        if (type === "BAKIYESIZ") {
            await prisma.$executeRaw`UPDATE "Reconciliation" SET "type" = 'BAKIYESIZ'::"RecType" WHERE "id" = ${reconciliation.id}`;
        }
    } catch (e) {
        console.error("Failed to update extra fields via raw query:", e);
    }

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId: senderId,
      module: "RECONCILIATION",
      action: "CREATE",
      recordId: reconciliation.id,
      newValue: reconciliation,
      description: `${reconciliation.period} dönemi için ${reconciliation.type} mutabakatı oluşturuldu.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    // Fetch the updated reconciliation with receiver details
    const finalReconciliation = await prisma.reconciliation.findUnique({
      where: { id: reconciliation.id },
      include: {
        receiver: true
      }
    });

    if (!finalReconciliation) {
        return NextResponse.json({ error: "Reconciliation not found after creation" }, { status: 500 });
    }

    const serializedReconciliation = {
      ...finalReconciliation,
      amount: finalReconciliation.amount ? Number(finalReconciliation.amount) : 0,
    };

    return NextResponse.json(serializedReconciliation);
  } catch (error) {
    console.error("Reconciliation creation error:", error);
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
    const type = searchParams.get("type");
    const status = searchParams.get("status");

    const where: any = {};

    if (companyId) {
      where.OR = [
        { senderId: companyId },
        { receiverId: companyId },
      ];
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
      
      where.OR = [
        { senderId: { in: companyIds } },
        { receiverId: { in: companyIds } },
      ];
    }

    if (type && type !== "ALL") where.type = type;
    if (status) where.status = status;

    const reconciliations = await prisma.reconciliation.findMany({
      where,
      include: {
        sender: true,
        receiver: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const serializedReconciliations = reconciliations.map(rec => ({
      ...rec,
      amount: rec.amount ? Number(rec.amount) : 0,
    }));

    return NextResponse.json(serializedReconciliations);
  } catch (error) {
    console.error("Reconciliations fetch error:", error);
    return NextResponse.json({
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
