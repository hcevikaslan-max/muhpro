import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { randomBytes } from "crypto";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const senderId = session.user.activeCompanyId;
    if (!senderId) {
        return NextResponse.json({ error: "Aktif şirket yok" }, { status: 400 });
    }

    const { data } = await req.json();
    
    if (!Array.isArray(data)) {
        return NextResponse.json({ error: "Geçersiz veri formatı" }, { status: 400 });
    }

    let count = 0;
    const errors = [];

    // Helper to parse amount
    const parseAmount = (val: any) => {
      if (val === undefined || val === null || val === "") return 0;
      if (typeof val === 'number') return val;
      
      let strVal = val.toString().trim();
      // Remove all non-numeric characters except . and ,
      strVal = strVal.replace(/[^\d,.-]/g, "");
      if (strVal === "") return 0;
      
      // Handle Turkish format (1.000,00) -> (1000.00)
      if (strVal.includes(",") && !strVal.includes(".")) {
         strVal = strVal.replace(",", ".");
      } else if (strVal.includes(".") && strVal.includes(",")) {
         // If both present, assume last one is decimal separator
         const lastDot = strVal.lastIndexOf(".");
         const lastComma = strVal.lastIndexOf(",");
         if (lastComma > lastDot) {
             strVal = strVal.replace(/\./g, "").replace(",", ".");
         } else {
             strVal = strVal.replace(/,/g, "");
         }
      }
      
      const parsed = parseFloat(strVal);
      return isNaN(parsed) ? 0 : parsed;
    };

    for (const [index, row] of data.entries()) {
        try {
            // Debug log
            console.log(`Processing row ${index}:`, JSON.stringify(row));

            // Try to get tax number from normalized keys, then fallbacks
            let taxNumber = row["VergiNo"] || row["VKN"];
            
            // If not found, try searching in all keys case-insensitively (backup for client-side parsing issues)
            if (!taxNumber) {
                const taxKey = Object.keys(row).find(k => 
                    ["vergino", "vkn", "vergi no", "tckimlikno", "tckn"].includes(k.toLowerCase().replace(/[^a-z]/g, ""))
                );
                if (taxKey) taxNumber = row[taxKey];
            }

            if (taxNumber) taxNumber = String(taxNumber).trim();

            if (!taxNumber) {
                console.log(`Row ${index} skipped. Available keys:`, Object.keys(row));
                errors.push(`Satır ${index + 1}: Vergi No/VKN bulunamadı. (Bulunan alanlar: ${Object.keys(row).join(", ")})`);
                continue; 
            }

            // Find or create company
            let receiver = await prisma.company.findUnique({
                where: { taxNumber }
            });

            const companyName = row["Unvan"] || row["Ad"] || "Bilinmeyen Şirket";
            const companyEmail = row["Eposta"] || row["Email"] || null;

            if (!receiver) {
                receiver = await prisma.company.create({
                    data: {
                        name: companyName,
                        taxNumber: taxNumber,
                    }
                });
            }

            // Find existing contact manually
            const existingContact = await prisma.contact.findFirst({
                where: {
                    companyId: senderId,
                    OR: [
                        { taxNumber: taxNumber || undefined },
                        { name: companyName }
                    ]
                }
            });

            if (existingContact) {
                await prisma.contact.update({
                    where: { id: existingContact.id },
                    data: {
                        name: companyName,
                        email: companyEmail,
                        phone: row["Telefon"] || row["Phone"] || null,
                        address: row["Adres"] || row["Address"] || null,
                    }
                });
            } else {
                await prisma.contact.create({
                    data: {
                        companyId: senderId,
                        taxNumber: taxNumber,
                        name: companyName,
                        email: companyEmail,
                        phone: row["Telefon"] || row["Phone"] || null,
                        address: row["Adres"] || row["Address"] || null,
                        type: "Müşteri"
                    }
                });
            }

            // Create Reconciliation
            const token = randomBytes(32).toString("hex");
            const amount = parseAmount(row["Tutar"]);
            const type = String(row["Tur"] || "CARI").trim().toUpperCase(); // Ensure uppercase and trimmed
            
            // Validate Type
            const validTypes = ["BA", "BS", "CARI"];
            const finalType = validTypes.includes(type) ? type : "CARI";

            // Calculate deadline (7 days from now)
            const deadline = new Date();
            deadline.setDate(deadline.getDate() + 7);

            const receiverEmail = row["Eposta"] ? String(row["Eposta"]).trim() : null;

            const rec = await prisma.reconciliation.create({
                data: {
                    type: finalType as any,
                    period: String(row["Donem"] || new Date().toISOString().slice(0, 7)).trim(),
                    amount: amount,
                    currency: "TRY",
                    senderId: senderId,
                    receiverId: receiver.id,
                    notes: row["Not"] ? String(row["Not"]).trim() : null,
                    status: "PENDING",
                    token: token,
                    ledgerData: [row] // Store the source row data
                }
            });

            // Manually update fields that might be missing in the runtime client
            try {
                await prisma.$executeRaw`UPDATE "Reconciliation" SET "receiverEmail" = ${receiverEmail}, "deadline" = ${deadline} WHERE "id" = ${rec.id}`;
                
                if (type === "BAKIYESIZ") {
                    await prisma.$executeRaw`UPDATE "Reconciliation" SET "type" = 'BAKIYESIZ'::"RecType" WHERE "id" = ${rec.id}`;
                }
            } catch (e) {
                console.error("Failed to update extra fields via raw query:", e);
            }
            count++;
        } catch (err) {
            console.error(`Row ${index + 1} error:`, err);
            errors.push(`Satır ${index + 1} hatası: ${err instanceof Error ? err.message : String(err)}`);
        }
    }

    return NextResponse.json({ count, errors });

  } catch (error) {
    console.error("Import error:", error);
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
