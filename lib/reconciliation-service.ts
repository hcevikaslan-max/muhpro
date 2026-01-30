import prisma from "./prisma";
import { sendEmail } from "./email";
import { sendWhatsApp } from "./whatsapp";
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { createLog } from "./logger";

export async function sendReconciliationNotifications(reconciliationId: string) {
  try {
    const reconciliation = await prisma.reconciliation.findUnique({
      where: { id: reconciliationId },
      include: {
        sender: true,
        receiver: true,
      },
    });

    if (!reconciliation) return { success: false, error: "Mutabakat bulunamadı" };

    // Fetch Mail Settings
    let mailSettings: any = await prisma.mailSettings.findUnique({
        where: { companyId: reconciliation.senderId }
    });

    if (!mailSettings) {
      const globalSettings = await prisma.systemParameter.findUnique({
        where: { key: "GLOBAL_SMTP_SETTINGS" }
      });
      if (globalSettings?.value) mailSettings = globalSettings.value;
    }

    // Generate link
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const link = `${baseUrl}/portal/reconciliation/${reconciliation.token}`;
    
    // Generate PDF (Simplified for service)
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    page.drawText('MUTABAKAT MEKTUBU', { x: 50, y: 750, size: 20, font });
    page.drawText(`Gonderen: ${reconciliation.sender.name}`, { x: 50, y: 700, size: 12, font });
    page.drawText(`Alici: ${reconciliation.receiver.name}`, { x: 50, y: 680, size: 12, font });
    page.drawText(`Donem: ${reconciliation.period}`, { x: 50, y: 660, size: 12, font });
    page.drawText(`Tutar: ${reconciliation.amount} ${reconciliation.currency}`, { x: 50, y: 640, size: 12, font });
    page.drawText(`Link: ${link}`, { x: 50, y: 600, size: 10, font });
    
    const pdfBytes = await pdfDoc.save();
    const pdfBuffer = Buffer.from(pdfBytes);

    const emailSubject = `Mutabakat Talebi: ${reconciliation.sender.name} - ${reconciliation.period}`;
    const emailHtml = `
      <h3>Mutabakat Talebi</h3>
      <p>Sayın ${reconciliation.receiver.name},</p>
      <p>${reconciliation.sender.name} firması ${reconciliation.period} dönemi için mutabakat talebinde bulunmuştur.</p>
      <p><strong>Tutar:</strong> ${reconciliation.amount} ${reconciliation.currency}</p>
      <p><a href="${link}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Mutabakatı İncele ve Yanıtla</a></p>
    `;

    if (reconciliation.receiverEmail) {
        await sendEmail({
            to: reconciliation.receiverEmail,
            subject: emailSubject,
            html: emailHtml,
            companyId: reconciliation.senderId,
            settings: mailSettings,
            attachments: [{
                filename: `Mutabakat_${reconciliation.period}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }]
        });

        await prisma.reconciliation.update({
            where: { id: reconciliationId },
            data: { emailSentAt: new Date() }
        });
    }

    // WhatsApp
    const integrationSettings = await prisma.integrationSettings.findUnique({
      where: { companyId: reconciliation.senderId }
    });

    if (integrationSettings?.whatsappNotifications && reconciliation.receiver.phone) {
      const whatsappMessage = `Sayın ${reconciliation.receiver.name}, ${reconciliation.sender.name} şirketi ile ${reconciliation.period} dönemi mutabakatınız için lütfen tıklayınız: ${link}`;
      const waSuccess = await sendWhatsApp({
        to: reconciliation.receiver.phone,
        message: whatsappMessage,
        companyId: reconciliation.senderId
      });

      if (waSuccess) {
        await prisma.reconciliation.update({
          where: { id: reconciliationId },
          data: { whatsappSentAt: new Date() }
        });
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Service send error:", error);
    return { success: false, error: String(error) };
  }
}
