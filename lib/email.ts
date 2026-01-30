import prisma from "./prisma";
import { deductCredits } from "./credits";

interface EmailAttachment {
    filename: string;
    content: Buffer | string;
    contentType?: string;
}

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  companyId: string;
  settings?: any;
  attachments?: EmailAttachment[];
}

export async function sendEmail({ to, subject, html, companyId, settings, attachments }: EmailOptions): Promise<boolean> {
  console.log("---------------------------------------------------");
  
  let finalSettings = settings;
  let isUsingCustomSMTP = false;

  // 1. If company settings are not provided or incomplete, use Super Admin settings
  if (!finalSettings || !finalSettings.smtpHost || !finalSettings.smtpUser) {
    const globalSettings = await prisma.systemParameter.findUnique({
      where: { key: "GLOBAL_SMTP_SETTINGS" }
    });
    
    if (globalSettings && globalSettings.value) {
      finalSettings = globalSettings.value;
      console.log("📧 USING GLOBAL SMTP SETTINGS");
    }
  } else {
    isUsingCustomSMTP = true;
    console.log(`📧 SENDING EMAIL VIA CUSTOM SMTP (${finalSettings.smtpHost})`);
  }

  // 2. Add site URL to template if using custom SMTP
  let finalHtml = html;
  if (isUsingCustomSMTP) {
    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://muhpro.com";
    const urlFooter = `<div style="margin-top: 20px; padding-top: 10px; border-top: 1px solid #eee; font-size: 12px; color: #666;">
      Bu e-posta <a href="${siteUrl}">${siteUrl}</a> üzerinden gönderilmiştir.
    </div>`;
    finalHtml = html + urlFooter;
  }

  // 3. Log the communication
  const log = await prisma.communicationLog.create({
    data: {
      companyId,
      type: "EMAIL",
      sender: finalSettings?.fromEmail || "system@muhpro.com",
      receiver: to,
      subject,
      content: finalHtml,
      status: "SENT",
      metadata: {
        usingGlobalSmtp: !isUsingCustomSMTP,
        smtpHost: finalSettings?.smtpHost
      }
    }
  });

  // 4. Deduct credits
  const creditSuccess = await deductCredits(companyId, "EMAIL", 1, `Email sent to ${to}`);
  if (!creditSuccess) {
    console.error(`Insufficient credits for company ${companyId}`);
    await prisma.communicationLog.update({
      where: { id: log.id },
      data: { status: "FAILED", metadata: { error: "Insufficient credits" } }
    });
    return false;
  }

  // 5. Mock sending logic (In production, use nodemailer here with finalSettings)
  const replyTo = isUsingCustomSMTP ? finalSettings.fromEmail : (finalSettings.replyTo || finalSettings.fromEmail);
  
  console.log(`From: ${finalSettings?.fromName} <${finalSettings?.fromEmail}>`);
  console.log(`Reply-To: ${replyTo}`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  if (attachments && attachments.length > 0) {
      console.log(`📎 Attachments: ${attachments.length} file(s)`);
  }
  console.log("Body Preview:", finalHtml.substring(0, 100) + "...");
  console.log("---------------------------------------------------");

  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  return true;
}
