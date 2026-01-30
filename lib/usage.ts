import prisma from "./prisma";

export async function checkUsageLimit(companyId: string, type: "PERSONNEL" | "RECONCILIATION") {
  const subscription = await prisma.companySubscription.findUnique({
    where: { companyId },
    include: { plan: true }
  });

  if (!subscription) {
    // If no subscription found, use default limits instead of blocking
    const defaultLimits = {
      personnel: 50,
      reconciliation: 100
    };

    if (type === "PERSONNEL") {
      const currentCount = await prisma.personnel.count({ where: { companyId } });
      if (currentCount >= defaultLimits.personnel) {
        return { 
          allowed: false, 
          message: `Ücretsiz kullanım limitine ulaştınız (${defaultLimits.personnel} personel). Devam etmek için lütfen abonelik başlatın.` 
        };
      }
    }

    if (type === "RECONCILIATION") {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const currentCount = await prisma.reconciliation.count({ 
        where: { 
          senderId: companyId,
          createdAt: { gte: startOfMonth }
        } 
      });

      if (currentCount >= defaultLimits.reconciliation) {
        return { 
          allowed: false, 
          message: `Ücretsiz aylık mutabakat limitine ulaştınız (${defaultLimits.reconciliation}). Devam etmek için lütfen abonelik başlatın.` 
        };
      }
    }

    return { allowed: true };
  }

  // Check expiration
  if (new Date(subscription.endDate) < new Date()) {
    return { allowed: false, message: "Abonelik süreniz dolmuştur." };
  }

  const limits = {
    personnel: subscription.personnelLimit ?? subscription.plan.personnelLimit,
    reconciliation: subscription.reconciliationLimit ?? subscription.plan.reconciliationLimit,
  };

  if (type === "PERSONNEL") {
    const currentCount = await prisma.personnel.count({ where: { companyId } });
    if (currentCount >= limits.personnel) {
      return { 
        allowed: false, 
        message: `Personel limitine ulaştınız (${limits.personnel}). Lütfen paketinizi yükseltin.` 
      };
    }
  }

  if (type === "RECONCILIATION") {
    // Check monthly usage
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const currentCount = await prisma.reconciliation.count({ 
      where: { 
        senderId: companyId,
        createdAt: { gte: startOfMonth }
      } 
    });

    if (currentCount >= limits.reconciliation) {
      return { 
        allowed: false, 
        message: `Aylık mutabakat limitine ulaştınız (${limits.reconciliation}). Lütfen paketinizi yükseltin.` 
      };
    }
  }

  return { allowed: true };
}
