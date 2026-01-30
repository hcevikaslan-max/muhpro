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

    const [totalCompanies, totalPersonnel, activeSubscriptions, plans] = await Promise.all([
      prisma.company.count(),
      prisma.personnel.count(),
      prisma.companySubscription.count({
        where: {
          status: "ACTIVE",
          endDate: { gte: new Date() }
        }
      }),
      prisma.subscriptionPlan.findMany({
        include: {
          _count: {
            select: { subscriptions: { where: { status: "ACTIVE" } } }
          }
        }
      })
    ]);

    // Simple revenue calculation (based on active subscriptions)
    const subscriptionsWithPlans = await prisma.companySubscription.findMany({
      where: {
        status: "ACTIVE",
        endDate: { gte: new Date() }
      },
      include: {
        plan: true
      }
    });

    const monthlyRevenue = subscriptionsWithPlans.reduce((acc, sub) => {
      // Basic logic: if interval is yearly, divide by 12 for monthly estimate
      const monthlyPrice = sub.plan.interval === "YEARLY" 
        ? Number(sub.plan.price) / 12 
        : Number(sub.plan.price);
      return acc + monthlyPrice;
    }, 0);

    return NextResponse.json({
      totalCompanies,
      totalPersonnel,
      activeSubscriptions,
      monthlyRevenue: Math.round(monthlyRevenue),
      popularPlans: plans.map(p => ({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        interval: p.interval,
        activeCount: p._count.subscriptions,
        personnelLimit: p.personnelLimit,
        reconciliationLimit: p.reconciliationLimit
      })).sort((a, b) => b.activeCount - a.activeCount).slice(0, 5)
    });
  } catch (error) {
    console.error("Super Admin Stats Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
