import prisma from "./prisma";

export async function deductCredits(companyId: string, type: "EMAIL" | "WHATSAPP", amount: number = 1, description?: string) {
  try {
    const subscription = await prisma.companySubscription.findUnique({
      where: { companyId },
    });

    if (!subscription) {
      console.warn(`No subscription found for company ${companyId}`);
      return false;
    }

    // Check if enough credits
    if (type === "EMAIL") {
      const limit = subscription.emailLimit || 0;
      const used = subscription.emailUsed || 0;
      if (used + amount > limit) {
        console.warn(`Company ${companyId} has insufficient email credits`);
        return false;
      }

      await prisma.companySubscription.update({
        where: { companyId },
        data: { emailUsed: { increment: amount } },
      });
    } else if (type === "WHATSAPP") {
      const limit = subscription.whatsappLimit || 0;
      const used = subscription.whatsappUsed || 0;
      if (used + amount > limit) {
        console.warn(`Company ${companyId} has insufficient WhatsApp credits`);
        return false;
      }

      await prisma.companySubscription.update({
        where: { companyId },
        data: { whatsappUsed: { increment: amount } },
      });
    }

    // Log transaction
    await prisma.creditTransaction.create({
      data: {
        companyId,
        type,
        amount: -amount,
        description: description || `${type} usage`,
      },
    });

    return true;
  } catch (error) {
    console.error("Error deducting credits:", error);
    return false;
  }
}

export async function addCredits(companyId: string, type: "EMAIL" | "WHATSAPP", amount: number, description?: string) {
  try {
    if (type === "EMAIL") {
      await prisma.companySubscription.update({
        where: { companyId },
        data: { emailLimit: { increment: amount } },
      });
    } else if (type === "WHATSAPP") {
      await prisma.companySubscription.update({
        where: { companyId },
        data: { whatsappLimit: { increment: amount } },
      });
    }

    await prisma.creditTransaction.create({
      data: {
        companyId,
        type,
        amount,
        description: description || `${type} credits added`,
      },
    });

    return true;
  } catch (error) {
    console.error("Error adding credits:", error);
    return false;
  }
}
