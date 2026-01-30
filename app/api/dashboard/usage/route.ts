import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    if (!companyId) {
      return NextResponse.json({ error: "No active company" }, { status: 400 });
    }

    const subscription = await prisma.companySubscription.findUnique({
      where: { companyId },
      include: { plan: true }
    });

    if (!subscription) {
      return NextResponse.json({ 
        hasSubscription: false,
        limits: { personnel: 5, reconciliation: 10 }, // Basic free limits
        usage: { personnel: 0, reconciliation: 0 }
      });
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [personnelCount, reconciliationCount] = await Promise.all([
      prisma.personnel.count({ where: { companyId } }),
      prisma.reconciliation.count({ 
        where: { 
          senderId: companyId,
          createdAt: { gte: startOfMonth }
        } 
      })
    ]);

    return NextResponse.json({
      hasSubscription: true,
      planName: subscription.plan.name,
      endDate: subscription.endDate,
      limits: {
        personnel: subscription.personnelLimit || subscription.plan.personnelLimit,
        reconciliation: subscription.reconciliationLimit || subscription.plan.reconciliationLimit,
      },
      usage: {
        personnel: personnelCount,
        reconciliation: reconciliationCount
      }
    });
  } catch (error) {
    console.error("Dashboard usage error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
