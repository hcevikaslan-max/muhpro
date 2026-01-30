import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";
import { sendEmail } from "@/lib/email";
import { sendWhatsApp } from "@/lib/whatsapp";
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const reconciliation = await prisma.reconciliation.findUnique({
      where: { id },
      include: {
        sender: true,
        receiver: true,
      },
    });

    if (!reconciliation) {
      return NextResponse.json({ error: "Mutabakat bulunamadı" }, { status: 404 });
    }

    // Check permission
    if (reconciliation.senderId !== session.user.activeCompanyId) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }

    if (!reconciliation.receiverEmail) {
      return NextResponse.json({ error: "Alıcı e-posta adresi tanımlı değil" }, { status: 400 });
    }

    // Fetch Mail Settings and Template
    let mailSettings: any = await prisma.mailSettings.findUnique({
        where: { companyId: reconciliation.senderId }
    });

    // If no company settings, try to use Global Settings
    if (!mailSettings) {
      const globalSettings = await prisma.systemParameter.findUnique({
        where: { key: "GLOBAL_SMTP_SETTINGS" }
      });
      
      if (globalSettings?.value) {
        // Use global settings but ensure we don't overwrite if partial company settings exist (though logic above is findUnique, so it's either/or)
        mailSettings = globalSettings.value;
      }
    }

    const mailTemplate = await prisma.mailTemplate.findUnique({
        where: {
            companyId_type: {
                companyId: reconciliation.senderId,
                type: "RECONCILIATION_SEND"
            }
        }
    });

    // Generate link
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const link = `${baseUrl}/portal/reconciliation/${reconciliation.token}`;
    
    // Calculate deadline (7 days from creation)
    const deadline = new Date(reconciliation.createdAt);
    deadline.setDate(deadline.getDate() + 7);
    const deadlineStr = deadline.toLocaleDateString("tr-TR");
    const createdStr = new Date(reconciliation.createdAt).toLocaleDateString("tr-TR");

    // Generate PDF
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage();
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let y = height - 50;

    // Title
    page.drawText('MUTABAKAT MEKTUBU', { x: 50, y, size: 20, font: boldFont });
    y -= 40;

    // Sender Info
    page.drawText('GÖNDEREN:', { x: 50, y, size: 12, font: boldFont });
    y -= 20;
    page.drawText(reconciliation.sender.name, { x: 50, y, size: 12, font });
    y -= 15;
    page.drawText(`VKN: ${reconciliation.sender.taxNumber}`, { x: 50, y, size: 12, font });
    y -= 30;

    // Receiver Info
    page.drawText('ALICI:', { x: 50, y, size: 12, font: boldFont });
    y -= 20;
    page.drawText(reconciliation.receiver.name, { x: 50, y, size: 12, font });
    y -= 15;
    page.drawText(`VKN: ${reconciliation.receiver.taxNumber}`, { x: 50, y, size: 12, font });
    y -= 40;

    // Details
    page.drawText(`Dönem: ${reconciliation.period}`, { x: 50, y, size: 12, font });
    y -= 20;
    page.drawText(`Tutar: ${reconciliation.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${reconciliation.currency}`, { x: 50, y, size: 12, font: boldFont });
    y -= 20;
    page.drawText(`Tarih: ${createdStr}`, { x: 50, y, size: 12, font });
    y -= 40;

    page.drawText('Sayın Yetkili,', { x: 50, y, size: 12, font });
    y -= 20;
    page.drawText('Yukarıda belirtilen dönem ve tutar için mutabakatınızı rica ederiz.', { x: 50, y, size: 12, font });
    y -= 30;

    if (reconciliation.notes) {
        page.drawText('Notlar:', { x: 50, y, size: 12, font: boldFont });
        y -= 15;
        // Simple text wrapping or truncation for notes (pdf-lib doesn't auto-wrap)
        const noteText = reconciliation.notes.length > 80 ? reconciliation.notes.substring(0, 80) + '...' : reconciliation.notes;
        page.drawText(noteText, { x: 50, y, size: 11, font });
    }

    const pdfBytes = await pdfDoc.save();
    const pdfBuffer = Buffer.from(pdfBytes);


    let emailHtml = "";
    let emailSubject = "";

    if (mailTemplate) {
        emailSubject = mailTemplate.subject
            .replace(/{{COMPANY_NAME}}/g, reconciliation.sender.name)
            .replace(/{{RECEIVER_NAME}}/g, reconciliation.receiver.name)
            .replace(/{{PERIOD}}/g, reconciliation.period)
            .replace(/{{AMOUNT}}/g, reconciliation.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 }))
            .replace(/{{BALANCE}}/g, reconciliation.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 }))
            .replace(/{{DEADLINE}}/g, deadlineStr);

        emailHtml = mailTemplate.body
            .replace(/{{COMPANY_NAME}}/g, reconciliation.sender.name)
            .replace(/{{RECEIVER_NAME}}/g, reconciliation.receiver.name)
            .replace(/{{PERIOD}}/g, reconciliation.period)
            .replace(/{{AMOUNT}}/g, reconciliation.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 }))
            .replace(/{{BALANCE}}/g, reconciliation.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 }))
            .replace(/{{DEADLINE}}/g, deadlineStr)
            .replace(/{{LINK}}/g, `<a href="${link}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Mutabakatı İncele / Yanıtla</a>`);
    } else {
        // Fallback to default template (Professional Design)
        emailSubject = `${reconciliation.sender.name} - Mutabakat Mektubu (${reconciliation.period})`;
        emailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
                    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
                    .header { background: #1e293b; color: #ffffff; padding: 25px; text-align: center; }
                    .header h1 { margin: 0; font-size: 22px; font-weight: 600; letter-spacing: 0.5px; }
                    .content { padding: 35px; }
                    .greeting { margin-bottom: 25px; font-size: 16px; }
                    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; background: #f8fafc; padding: 20px; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 25px; }
                    .info-item { display: flex; flex-direction: column; }
                    .info-label { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600; margin-bottom: 4px; }
                    .info-value { font-size: 14px; color: #0f172a; font-weight: 500; }
                    
                    .balance-card { background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 1px solid #bfdbfe; border-radius: 12px; padding: 25px; text-align: center; margin: 30px 0; }
                    .balance-title { font-size: 13px; color: #1e40af; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-bottom: 8px; }
                    .balance-amount { font-size: 32px; font-weight: 800; color: #1e3a8a; letter-spacing: -0.5px; }
                    
                    .action-area { text-align: center; margin-top: 35px; padding-top: 25px; border-top: 1px solid #f1f5f9; }
                    .btn { background-color: #2563eb; color: #ffffff !important; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2); transition: all 0.2s; }
                    .btn:hover { background-color: #1d4ed8; transform: translateY(-1px); box-shadow: 0 6px 8px -1px rgba(37, 99, 235, 0.3); }
                    
                    .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
                    .deadline-badge { display: inline-block; background: #fee2e2; color: #991b1b; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; margin-left: 8px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>MUTABAKAT MEKTUBU</h1>
                    </div>
                    <div class="content">
                        <div class="greeting">
                            Sayın <strong>${reconciliation.receiver.name}</strong>,
                            <p style="color: #64748b; font-size: 14px; margin-top: 8px;">
                                ${reconciliation.sender.name} kayıtlarına göre cari hesap bakiyeniz aşağıda sunulmuştur.
                            </p>
                        </div>
                        
                        <div class="info-grid">
                            <div class="info-item">
                                <span class="info-label">Dönem</span>
                                <span class="info-value">${reconciliation.period}</span>
                            </div>
                            <div class="info-item">
                                <span class="info-label">Tür</span>
                                <span class="info-value">${reconciliation.type}</span>
                            </div>
                            <div class="info-item">
                                <span class="info-label">Oluşturma Tarihi</span>
                                <span class="info-value">${createdStr}</span>
                            </div>
                            <div class="info-item">
                                <span class="info-label">Son Geçerlilik</span>
                                <span class="info-value" style="color: #dc2626;">${deadlineStr}</span>
                            </div>
                        </div>

                        <div class="balance-card">
                            <div class="balance-title">TOPLAM BAKİYE</div>
                            <div class="balance-amount">
                                ${reconciliation.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} <span style="font-size: 20px;">${reconciliation.currency}</span>
                            </div>
                        </div>

                        <p style="text-align: center; color: #64748b; font-size: 14px; margin-bottom: 0;">
                            Lütfen aşağıdaki butonu kullanarak veya ekteki PDF dosyasını inceleyerek mutabakat durumunuzu bildiriniz.
                        </p>

                        <div class="action-area">
                            <a href="${link}" class="btn">Mutabakatı İncele ve Yanıtla</a>
                        </div>
                    </div>
                    <div class="footer">
                        <p>Bu e-posta <strong>${reconciliation.sender.name}</strong> adına gönderilmiştir.</p>
                        <p>${reconciliation.sender.address || ""} | ${reconciliation.sender.email || ""}</p>
                    </div>
                </div>
            </body>
            </html>
        `;

    const success = await sendEmail({
      to: reconciliation.receiverEmail,
      subject: emailSubject,
      html: emailHtml,
      companyId: reconciliation.senderId,
      settings: mailSettings, // Pass custom settings to the email service
      attachments: [{
          filename: `Mutabakat_${reconciliation.period}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
      }]
    });

    if (success) {
      await prisma.reconciliation.update({
        where: { id },
        data: {
          emailSentAt: new Date(),
        },
      });

      await createLog({
        userId: session.user.id,
        companyId: reconciliation.senderId,
        module: "RECONCILIATION",
        action: "EMAIL_SENT",
        recordId: reconciliation.id,
        description: `${reconciliation.receiver.name} firmasına mutabakat e-postası gönderildi.`,
      });

      // Send WhatsApp if enabled and receiver has phone
      const integrationSettings = await prisma.integrationSettings.findUnique({
        where: { companyId: reconciliation.senderId }
      });

      if (integrationSettings?.whatsappNotifications && reconciliation.receiver.phone) {
        const whatsappMessage = `Sayın ${reconciliation.receiver.name}, ${reconciliation.sender.name} şirketi ile ${reconciliation.period} dönemi mutabakatınız için lütfen tıklayınız: ${link}`;
        try {
          const waSuccess = await sendWhatsApp({
            to: reconciliation.receiver.phone,
            message: whatsappMessage,
            companyId: reconciliation.senderId
          });

          if (waSuccess) {
            await prisma.reconciliation.update({
              where: { id },
              data: { whatsappSentAt: new Date() }
            });
          }
        } catch (wsError) {
          console.error("WhatsApp send error:", wsError);
          // Don't fail the whole request if WhatsApp fails
        }
      }

      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: "E-posta gönderilemedi" }, { status: 500 });
    }

  } catch (error) {
    console.error("Email send error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
