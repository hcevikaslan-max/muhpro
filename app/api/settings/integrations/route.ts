import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { randomBytes } from "crypto";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    if (!companyId) {
      return NextResponse.json({ error: "No active company" }, { status: 400 });
    }

    const settings = await prisma.integrationSettings.findUnique({
      where: { companyId },
    });

    // If apiKey request (via header)
    const apiKey = req.headers.get("x-api-key");
    if (apiKey) {
        // This block is for the Connector Script to fetch config
        const integration = await prisma.integrationSettings.findFirst({
            where: { apiKey }
        });
        
        if (!integration) {
             return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
        }
        
        return NextResponse.json({
            erpType: integration.erpType,
            queries: {
                contacts: integration.contactQuery,
                balances: integration.balanceQuery,
                aging: integration.agingQuery
            },
            interval: integration.syncInterval
        });
    }

    // For Frontend UI
    if (!settings) {
        // Return default empty
        return NextResponse.json({
            erpType: "OTHER",
            contactQuery: "",
            balanceQuery: "",
            agingQuery: "",
            invoiceQuery: "",
            isActive: true,
            syncInterval: 60,
            apiKey: null, // Don't generate yet
            whatsappNotifications: false,
            readReceipts: false,
            allowCustomerUploads: true,
            notifyOnNewData: true,
            autoSendSync: false
        });
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Integration settings fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || !session.user) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
    
        const companyId = session.user.activeCompanyId;
        if (!companyId) {
          return NextResponse.json({ error: "No active company" }, { status: 400 });
        }

        // Permission Check
    const companyUser = await prisma.companyUser.findUnique({
        where: {
            userId_companyId: {
                userId: session.user.id,
                companyId
            }
        }
    });

    const isGlobalAdmin = session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN";
    const canManage = companyUser?.role === "OWNER" || companyUser?.role === "ADMIN" || companyUser?.canManageCompany;

    if (!isGlobalAdmin && !canManage) {
         console.log(`Permission denied for user ${session.user.id} on company ${companyId}`);
         return NextResponse.json({ error: "Bu işlem için yetkiniz yok." }, { status: 403 });
    }

    const body = await req.json();
    console.log("Integration settings update body:", JSON.stringify(body, null, 2));
    
    // Ensure API Key exists
    let apiKey = body.apiKey;
        if (!apiKey) {
            apiKey = randomBytes(32).toString("hex");
        }

        // Prepare update data - only include fields that are present in the body
        const updateData: any = {};
        if (body.erpType !== undefined) updateData.erpType = body.erpType;
        if (body.contactQuery !== undefined) updateData.contactQuery = body.contactQuery;
        if (body.balanceQuery !== undefined) updateData.balanceQuery = body.balanceQuery;
        if (body.agingQuery !== undefined) updateData.agingQuery = body.agingQuery;
        if (body.invoiceQuery !== undefined) updateData.invoiceQuery = body.invoiceQuery;
        if (body.isActive !== undefined) updateData.isActive = body.isActive;
        if (body.syncInterval !== undefined) updateData.syncInterval = body.syncInterval;
        if (body.whatsappNotifications !== undefined) updateData.whatsappNotifications = body.whatsappNotifications;
        if (body.readReceipts !== undefined) updateData.readReceipts = body.readReceipts;
        if (body.allowCustomerUploads !== undefined) updateData.allowCustomerUploads = body.allowCustomerUploads;
        if (body.notifyOnNewData !== undefined) updateData.notifyOnNewData = body.notifyOnNewData;
        if (body.autoSendSync !== undefined) updateData.autoSendSync = body.autoSendSync;

        // Prepare create data with defaults
        const createData: any = {
            companyId,
            apiKey: apiKey,
            erpType: body.erpType || "OTHER",
            contactQuery: body.contactQuery || "",
            balanceQuery: body.balanceQuery || "",
            agingQuery: body.agingQuery || "",
            invoiceQuery: body.invoiceQuery || "",
            isActive: body.isActive !== undefined ? body.isActive : true,
            syncInterval: body.syncInterval || 60,
            whatsappNotifications: body.whatsappNotifications || false,
            readReceipts: body.readReceipts || false,
            allowCustomerUploads: body.allowCustomerUploads !== undefined ? body.allowCustomerUploads : true,
            notifyOnNewData: body.notifyOnNewData !== undefined ? body.notifyOnNewData : true,
            autoSendSync: body.autoSendSync || false
        };

        const settings = await prisma.integrationSettings.upsert({
            where: { companyId },
            update: updateData,
            create: createData
        });

        return NextResponse.json(settings);

    } catch (error) {
        console.error("Integration settings update error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
