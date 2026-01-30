import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";
import { sendEmail } from "@/lib/email";
import { generateReconciliationPDF } from "@/lib/pdf";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    if (!companyId) {
        return NextResponse.json({ error: "Company not selected" }, { status: 400 });
    }

    // Find pending reconciliations that haven't been reminded in last 3 days
    // OR haven't been sent at all (though those should use send-email, but we can catch them here too if wanted)
    // Here we focus on REMINDERS for already sent items.
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const pendingReconciliations = await prisma.reconciliation.findMany({
      where: {
        senderId: companyId,
        status: "PENDING",
        emailSentAt: { not: null }, // Must have been sent initially
        receiverEmail: { not: null },
        OR: [
          { lastReminderAt: null },
          { lastReminderAt: { lt: threeDaysAgo } }
        ]
      },
      include: {
        sender: true,
        receiver: true,
      },
      take: 20 // Limit to avoid timeout
    });

    if (pendingReconciliations.length === 0) {
        return NextResponse.json({ count: 0, message: "Hatırlatma yapılacak mutabakat bulunamadı." });
    }

    const mailSettings = await prisma.mailSettings.findUnique({
        where: { companyId }
    });

    let successCount = 0;

    for (const rec of pendingReconciliations) {
        try {
            // Generate PDF
            const pdfBuffer = await generateReconciliationPDF(rec);
            
            // Generate Link
            const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
            const link = `${baseUrl}/portal/reconciliation/${rec.token}`;

            const emailSubject = `HATIRLATMA: ${rec.period} Mutabakatı - ${rec.sender.name}`;
            const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f4f4f5; margin: 0; padding: 0; }
                    .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
                    .header { background-color: #f59e0b; padding: 30px; text-align: center; }
                    .header h1 { margin: 0; color: white; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
                    .content { padding: 40px; }
                    .info-box { background-color: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 20px; margin: 20px 0; }
                    .amount { font-size: 24px; font-weight: 800; color: #d97706; }
                    .footer { background-color: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
                    .btn { display: inline-block; background-color: #f59e0b; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 20px; transition: background-color 0.2s; }
                    .btn:hover { background-color: #d97706; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>Mutabakat Hatırlatması</h1>
                    </div>
                    <div class="content">
                        <p>Sayın <strong>${rec.receiver.name}</strong>,</p>
                        <p>${rec.sender.name} firması ile <strong>${rec.period}</strong> dönemi için mutabakat süreciniz henüz tamamlanmamıştır.</p>
                        
                        <div class="info-box">
                            <p style="margin: 0 0 10px 0; color: #92400e; font-weight: 600;">Bakiyeniz:</p>
                            <div class="amount">${Number(rec.amount).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${rec.currency}</div>
                            <p style="margin: 10px 0 0 0; font-size: 14px; color: #92400e;">(${rec.type === 'BA' ? 'Borçlusunuz' : rec.type === 'BS' ? 'Alacaklısınız' : 'Bakiye'})</p>
                        </div>

                        <p>Lütfen aşağıdaki bağlantıyı kullanarak mutabakatı inceleyiniz ve onaylayınız/reddediniz.</p>
                        
                        <div style="text-align: center;">
                            <a href="${link}" class="btn">Mutabakatı Görüntüle</a>
                        </div>
                    </div>
                    <div class="footer">
                        <p>Bu e-posta <strong>${rec.sender.name}</strong> adına gönderilmiştir.</p>
                    </div>
                </div>
            </body>
            </html>
            `;

            const success = await sendEmail({
                to: rec.receiverEmail!,
                subject: emailSubject,
                html: emailHtml,
                companyId: companyId,
                settings: mailSettings,
                attachments: [{
                    filename: `Mutabakat_${rec.period}.pdf`,
                    content: pdfBuffer,
                    contentType: 'application/pdf'
                }]
            });

            if (success) {
                await prisma.reconciliation.update({
                    where: { id: rec.id },
                    data: {
                        lastReminderAt: new Date(),
                        reminderCount: { increment: 1 }
                    }
                });
                successCount++;
            }

        } catch (e) {
            console.error(`Failed to remind ${rec.id}:`, e);
        }
    }

    await createLog({
        userId: session.user.id,
        companyId: companyId,
        module: "RECONCILIATION",
        action: "REMIND_ALL",
        description: `${successCount} adet firmaya hatırlatma e-postası gönderildi.`,
    });

    return NextResponse.json({ count: successCount, message: `${successCount} adet hatırlatma gönderildi.` });

  } catch (error) {
    console.error("Reminder error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
