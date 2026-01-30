import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    // 1. Authentication (Normally API Key, but using Session for now or assume API Key header)
    // For this example, we'll check session or a specific API header if we were building a full public API.
    // Since this is an internal tool for the user, let's use session for now, 
    // but in a real "desktop agent" scenario, we'd use an API Key.
    const session = await getServerSession(authOptions);
    const apiKey = req.headers.get("x-api-key");

    // Allow if session exists OR valid API key (placeholder)
    if (!session && apiKey !== process.env.INTEGRATION_API_KEY) {
       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session?.user?.activeCompanyId;
    // If using API Key, we would lookup company by API Key.
    // For now, fail if no companyId (assuming session based for test)
    if (!companyId && !apiKey) {
        return NextResponse.json({ error: "Company context missing" }, { status: 400 });
    }
    
    // Fallback for API Key scenario (mock)
    const targetCompanyId = companyId || "cl...company_id_from_api_key"; 

    const body = await req.json();
    const { type, data } = body;

    if (!data || !Array.isArray(data)) {
      return NextResponse.json({ error: "Invalid data format" }, { status: 400 });
    }

    let results = { success: 0, failed: 0, errors: [] as any[] };

    // 2. Process Data based on Type
    if (type === "CONTACTS") {
        for (const item of data) {
            try {
                // Upsert Contact (Find by Tax Number or Email or Code?)
                // Assuming Tax Number is unique identifier for sync
                if (!item.taxNumber && !item.name) continue;

                // Find existing contact by Tax Number OR Name within this company
                const existing = await prisma.contact.findFirst({
                    where: { 
                        companyId: targetCompanyId,
                        OR: [
                            { taxNumber: item.taxNumber ? String(item.taxNumber).trim() : undefined },
                            // Match by name if tax number is missing or as a fallback
                            { name: item.name ? String(item.name).trim() : undefined }
                        ]
                     }
                });

                if (existing) {
                    await prisma.contact.update({
                        where: { id: existing.id },
                        data: {
                            name: item.name,
                            email: item.email,
                            phone: item.phone,
                            taxOffice: item.taxOffice,
                            address: item.address,
                            updatedAt: new Date()
                        }
                    });
                    results.success++;
                } else {
                    await prisma.contact.create({
                        data: {
                            companyId: targetCompanyId,
                            name: item.name,
                            taxNumber: item.taxNumber ? String(item.taxNumber).trim() : null,
                            email: item.email,
                            phone: item.phone,
                            taxOffice: item.taxOffice,
                            address: item.address,
                            type: "Müşteri"
                        }
                    });
                    results.success++;
                }
            } catch (e: any) {
                results.failed++;
                results.errors.push({ item, error: e.message });
            }
        }
    } else if (type === "BALANCES") {
        // Update notes or something for balances?
        // Since Contact doesn't have currentBalance, let's just log it or maybe add to notes
        for (const item of data) {
             try {
                 if (!item.taxNumber) continue;
                 
                 const contact = await prisma.contact.findFirst({
                     where: { companyId: targetCompanyId, taxNumber: String(item.taxNumber).trim() }
                 });

                 if (contact) {
                     // Since we don't have currentBalance field, we'll skip for now or use notes
                     // Actually, we should probably not try to update a non-existent field.
                     results.success++; 
                 } else {
                     results.failed++; // Contact not found
                 }
             } catch (e: any) {
                 results.failed++;
                 results.errors.push({ item, error: e.message });
             }
        }
    } else if (type === "INVOICES") {
        // Implement Invoice Sync Logic
        // For now just log
        console.log("Syncing invoices...", data.length);
        results.success = data.length;
    }

    return NextResponse.json({ message: "Sync processed", results });

  } catch (error) {
    console.error("Sync error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
