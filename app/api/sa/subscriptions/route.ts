import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const subscriptions = await prisma.companySubscription.findMany({
      include: {
        company: {
          include: {
            _count: {
              select: { personnel: true }
            }
          }
        },
        plan: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Fetch reconciliation counts separately (per month)
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const subscriptionsWithUsage = await Promise.all(subscriptions.map(async (sub) => {
      const reconciliationCount = await prisma.reconciliation.count({
        where: {
          senderId: sub.companyId,
          createdAt: { gte: startOfMonth }
        }
      });

      return {
        ...sub,
        usage: {
          personnel: sub.company._count.personnel,
          reconciliation: reconciliationCount
        }
      };
    }));

    return NextResponse.json(subscriptionsWithUsage);
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim. Bu işlem için Super Admin yetkisi gereklidir." }, { status: 401 });
    }

    const body = await req.json();
    const { 
      companyId, planId, endDate, companyLimit, personnelLimit, 
      reconciliationLimit, emailLimit, whatsappLimit,
      canUseWhatsApp, canUseCustomMail, canUseMaturityTracking, canUseSmartComparison
    } = body;

    // Temel doğrulama
    if (!companyId) {
      return NextResponse.json({ error: "Lütfen bir firma seçin." }, { status: 400 });
    }
    if (!planId) {
      return NextResponse.json({ error: "Lütfen bir paket seçin." }, { status: 400 });
    }
    if (!endDate) {
      return NextResponse.json({ error: "Lütfen bir bitiş tarihi seçin." }, { status: 400 });
    }

    const endDateObj = new Date(endDate);
    if (isNaN(endDateObj.getTime())) {
      return NextResponse.json({ error: "Geçersiz bitiş tarihi formatı." }, { status: 400 });
    }

    const subscription = await prisma.companySubscription.upsert({
      where: { companyId },
      update: {
        planId,
        endDate: endDateObj,
        companyLimit: companyLimit ? parseInt(companyLimit) : null,
        personnelLimit: personnelLimit ? parseInt(personnelLimit) : null,
        reconciliationLimit: reconciliationLimit ? parseInt(reconciliationLimit) : null,
        emailLimit: emailLimit ? parseInt(emailLimit) : null,
        whatsappLimit: whatsappLimit ? parseInt(whatsappLimit) : null,
        canUseWhatsApp: canUseWhatsApp !== undefined ? !!canUseWhatsApp : false,
        canUseCustomMail: canUseCustomMail !== undefined ? !!canUseCustomMail : false,
        canUseMaturityTracking: canUseMaturityTracking !== undefined ? !!canUseMaturityTracking : false,
        canUseSmartComparison: canUseSmartComparison !== undefined ? !!canUseSmartComparison : false,
        status: "ACTIVE", // Güncellendiğinde tekrar aktif et
      },
      create: {
        companyId,
        planId,
        endDate: endDateObj,
        companyLimit: companyLimit ? parseInt(companyLimit) : null,
        personnelLimit: personnelLimit ? parseInt(personnelLimit) : null,
        reconciliationLimit: reconciliationLimit ? parseInt(reconciliationLimit) : null,
        emailLimit: emailLimit ? parseInt(emailLimit) : null,
        whatsappLimit: whatsappLimit ? parseInt(whatsappLimit) : null,
        canUseWhatsApp: !!canUseWhatsApp,
        canUseCustomMail: !!canUseCustomMail,
        canUseMaturityTracking: !!canUseMaturityTracking,
        canUseSmartComparison: !!canUseSmartComparison,
        status: "ACTIVE",
      },
    });

    return NextResponse.json(subscription);
  } catch (error) {
    console.error("Subscription save error:", error);
    return NextResponse.json({ 
      error: "Abonelik kaydedilirken bir hata oluştu.", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
