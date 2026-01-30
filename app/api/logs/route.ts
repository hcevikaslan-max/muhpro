import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const module = searchParams.get("module");
    const action = searchParams.get("action");
    const companyId = session.user.activeCompanyId;

    const where: any = {};
    
    if (companyId) {
      where.companyId = companyId;
    } else if (session.user.role === "SUPER_ADMIN") {
      // Super admin can see everything if no company selected
    } else {
      // If "All Companies" selected, show logs for all companies the user is part of
      const userCompanies = await prisma.companyUser.findMany({
        where: { userId: session.user.id },
        select: { companyId: true }
      });
      const companyIds = userCompanies.map(uc => uc.companyId);
      where.companyId = { in: companyIds };
    }

    if (module) where.module = module;
    if (action) where.action = action;

    const logs = await prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100, // Limit to last 100 logs
    });

    return NextResponse.json(logs);
  } catch (error) {
    console.error("Logs fetch error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
