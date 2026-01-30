import prisma from "./prisma";
import { deductCredits } from "./credits";

interface WhatsAppOptions {
  to: string;
  message: string;
  companyId: string;
}

export async function sendWhatsApp({ to, message, companyId }: WhatsAppOptions): Promise<boolean> {
  console.log("---------------------------------------------------");
  console.log(`📱 SENDING WHATSAPP MESSAGE`);
  console.log(`To: ${to}`);
  console.log(`Message: ${message}`);
  
  // 1. Log the communication
  const log = await prisma.communicationLog.create({
    data: {
      companyId,
      type: "WHATSAPP",
      sender: "system", // WhatsApp typically uses a central number/system
      receiver: to,
      content: message,
      status: "SENT",
    }
  });

  // 2. Deduct WhatsApp credits (separate from email)
  const creditSuccess = await deductCredits(companyId, "WHATSAPP", 1, `WhatsApp sent to ${to}`);
  if (!creditSuccess) {
    console.error(`Insufficient WhatsApp credits for company ${companyId}`);
    await prisma.communicationLog.update({
      where: { id: log.id },
      data: { status: "FAILED", metadata: { error: "Insufficient credits" } }
    });
    return false;
  }

  // 3. Mock sending logic (In production, use a WA API like Twilio, Meta API, etc.)
  console.log("---------------------------------------------------");

  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  return true;
}
