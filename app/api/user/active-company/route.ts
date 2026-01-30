import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId } = await req.json();

    if (!companyId) {
      return NextResponse.json({ error: "Şirket ID'si zorunludur" }, { status: 400 });
    }

    if (companyId === "all") {
      // Set active company to null (means All Companies)
      await prisma.user.update({
        where: { id: session.user.id },
        data: { activeCompanyId: null },
      });

      // Audit Log
      await createLog({
        userId: session.user.id,
        module: "USER",
        action: "UPDATE",
        description: "Aktif firma 'Tüm Firmalar' olarak değiştirildi.",
        userAgent: req.headers.get("user-agent") || undefined,
      });

      return NextResponse.json({
        activeCompanyId: null,
        companyName: "Tüm Firmalar",
      });
    }

    // Verify user belongs to the company or has global access
    const userRole = session.user.role;
    const hasGlobalAccess = userRole === "SUPER_ADMIN" || await prisma.companyUser.findFirst({
      where: {
        userId: session.user.id,
        canManageCompany: true
      }
    });

    if (!hasGlobalAccess) {
      const userCompany = await prisma.companyUser.findUnique({
        where: {
          userId_companyId: {
            userId: session.user.id,
            companyId: companyId,
          },
        },
      });

      if (!userCompany) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    // Update active company in database
    await prisma.user.update({
      where: { id: session.user.id },
      data: { activeCompanyId: companyId },
    });

    // Get company details for the response
    const company = await prisma.company.findUnique({
      where: { id: companyId },
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId: companyId,
      module: "USER",
      action: "UPDATE",
      description: `Aktif firma '${company?.name}' olarak değiştirildi.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({
      activeCompanyId: companyId,
      companyName: company?.name,
    });
  } catch (error) {
    console.error("[ACTIVE_COMPANY_PATCH]", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
