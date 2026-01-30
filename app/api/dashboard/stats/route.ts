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
    let companyIds: string[] = [];

    if (companyId) {
      companyIds = [companyId];
    } else {
      // Fetch all companies user belongs to
      const userCompanies = await prisma.companyUser.findMany({
        where: { userId: session.user.id },
        select: { companyId: true }
      });
      companyIds = userCompanies.map(uc => uc.companyId);
    }

    if (companyIds.length === 0) {
      return NextResponse.json({
        totalSent: { count: 0, amount: 0 },
        pending: { count: 0, amount: 0 },
        approved: { count: 0, rate: 0 },
        discrepancies: { count: 0 }
      });
    }

    const companyFilter = companyIds.length === 1 ? companyIds[0] : { in: companyIds };

    // Toplam Gönderilen
    const totalSent = await prisma.reconciliation.count({
      where: { senderId: companyFilter }
    });

    const totalSentAmount = await prisma.reconciliation.aggregate({
      where: { senderId: companyFilter },
      _sum: { amount: true }
    });

    // Bekleyenler
    const pending = await prisma.reconciliation.count({
      where: { 
        OR: [
          { senderId: companyFilter, status: "PENDING" },
          { receiverId: companyFilter, status: "PENDING" }
        ]
      }
    });

    const pendingAmount = await prisma.reconciliation.aggregate({
      where: { 
        OR: [
          { senderId: companyFilter, status: "PENDING" },
          { receiverId: companyFilter, status: "PENDING" }
        ]
      },
      _sum: { amount: true }
    });

    // Onaylananlar (Eşleşenler)
    const approved = await prisma.reconciliation.count({
      where: { 
        OR: [
          { senderId: companyFilter, status: "APPROVED" },
          { receiverId: companyFilter, status: "APPROVED" }
        ]
      }
    });

    // Uyuşmazlıklar
    const discrepancies = await prisma.reconciliation.count({
      where: { 
        OR: [
          { senderId: companyFilter, status: "DISCREPANCY" },
          { receiverId: companyFilter, status: "DISCREPANCY" }
        ]
      }
    });

    return NextResponse.json({
      totalSent: {
        count: totalSent,
        amount: totalSentAmount._sum.amount ? Number(totalSentAmount._sum.amount) : 0
      },
      pending: {
        count: pending,
        amount: pendingAmount._sum.amount ? Number(pendingAmount._sum.amount) : 0
      },
      approved: {
        count: approved,
        rate: totalSent > 0 ? Math.round((approved / totalSent) * 100) : 0
      },
      discrepancies: {
        count: discrepancies
      }
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
