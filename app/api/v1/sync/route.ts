import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { randomBytes } from "crypto";
import { RecType } from "@prisma/client";
import { sendReconciliationNotifications } from "@/lib/reconciliation-service";

export async function POST(req: Request) {
  try {
    // 1. Authentication
    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized. Missing or invalid Bearer token." }, { status: 401 });
    }

    const apiKey = authHeader.split(" ")[1];
    
    // Find company by API Key
    const sender = await prisma.company.findFirst({
      where: { apiKey },
      include: { integrationSettings: true }
    });

    if (!sender) {
      return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
    }

    const autoSend = sender.integrationSettings?.autoSendSync || false;

    // 2. Parse Body
    const body = await req.json();
    const { items } = body;

    if (!items || !Array.isArray(items)) {
      return NextResponse.json({ error: "Invalid payload. 'items' array required." }, { status: 400 });
    }

    const results = [];
    const successIds = [];

    for (const item of items) {
      try {
        // Validation
        if (!item.taxNumber || !item.period || item.amount === undefined) {
          results.push({ 
            status: "error", 
            error: "Missing required fields (taxNumber, period, amount)", 
            item 
          });
          continue;
        }

        // Validate Type
        let type: RecType = "CARI";
        if (item.type && Object.values(RecType).includes(item.type as RecType)) {
          type = item.type as RecType;
        }

        // Step 1: Find or Create Contact (Address Book)
        let contact = await prisma.contact.findFirst({
          where: { 
            companyId: sender.id,
            taxNumber: item.taxNumber
          }
        });

        if (!contact) {
          contact = await prisma.contact.create({
            data: {
              companyId: sender.id,
              name: item.name || "Bilinmeyen Firma",
              taxNumber: item.taxNumber,
              email: item.email,
              type: "Diğer"
            }
          });
        } else if (item.name || item.email) {
            // Update contact info if provided
            await prisma.contact.update({
                where: { id: contact.id },
                data: {
                    name: item.name || contact.name,
                    email: item.email || contact.email
                }
            });
        }

        // Step 2: Find or Create Receiver Company (System Identity)
        let receiver = await prisma.company.findUnique({
          where: { taxNumber: item.taxNumber }
        });

        if (!receiver) {
          // Create skeleton company
          receiver = await prisma.company.create({
            data: {
              name: item.name || "Bilinmeyen Firma",
              taxNumber: item.taxNumber,
              email: item.email,
              // Minimal required fields
            }
          });
        }

        // Step 3: Create Reconciliation
        const token = randomBytes(32).toString("hex");
        
        const rec = await prisma.reconciliation.create({
          data: {
            type,
            period: item.period,
            amount: item.amount,
            currency: item.currency || "TRY",
            senderId: sender.id,
            receiverId: receiver.id,
            receiverEmail: item.email || contact.email,
            token,
            status: "PENDING",
            notes: item.notes
          }
        });

        // Auto Send if enabled
        if (autoSend) {
          await sendReconciliationNotifications(rec.id);
        }

        results.push({ status: "success", id: rec.id, token });
        successIds.push(rec.id);

      } catch (e: any) {
        console.error("Sync item error:", e);
        results.push({ status: "error", error: e.message, item });
      }
    }

    return NextResponse.json({ 
      success: true, 
      processed: items.length,
      succeeded: successIds.length,
      results 
    });

  } catch (error: any) {
    console.error("Sync API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  // Health check & Company Info
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = authHeader.split(" ")[1];
  const company = await prisma.company.findFirst({
    where: { apiKey },
    select: { id: true, name: true, taxNumber: true }
  });

  if (!company) {
    return NextResponse.json({ error: "Invalid API Key" }, { status: 401 });
  }

  return NextResponse.json({ 
    status: "online", 
    company,
    endpoints: {
      sync: "POST /api/v1/sync"
    }
  });
}
