import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { personnelId, startDate, endDate, days, type, description, status } = body;
    
    let companyId = session.user.activeCompanyId;
    let oldData = null;

    if (companyId) {
      oldData = await prisma.annualLeave.findUnique({
        where: { id, companyId }
      });
    } else {
      // Find record and verify access
      oldData = await prisma.annualLeave.findUnique({ where: { id } });
      if (oldData) {
        // Verify access if not SUPER_ADMIN
        if (session.user.role !== "SUPER_ADMIN") {
          const hasAccess = await prisma.companyUser.findUnique({
            where: {
              userId_companyId: {
                userId: session.user.id,
                companyId: oldData.companyId
              }
            }
          });
          
          if (!hasAccess) oldData = null;
        }
        
        if (oldData) {
          companyId = oldData.companyId;
        }
      }
    }

    if (!oldData) {
      return NextResponse.json({ error: "İzin kaydı bulunamadı" }, { status: 404 });
    }

    const parseDate = (val: any) => {
      if (!val || val === "") return null;
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    };

    const parsedStartDate = startDate ? parseDate(startDate) : undefined;
    const parsedEndDate = endDate ? parseDate(endDate) : undefined;

    let newCompanyId = undefined;
    if (personnelId && personnelId !== oldData.personnelId) {
      const personnel = await prisma.personnel.findUnique({
        where: { id: personnelId },
        select: { companyId: true }
      });

      if (!personnel) {
        return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });
      }

      newCompanyId = personnel.companyId;
    }

    const updatedLeave = await prisma.annualLeave.update({
      where: { id },
      data: {
        personnelId: personnelId || undefined,
        companyId: newCompanyId,
        startDate: parsedStartDate || undefined,
        endDate: parsedEndDate || undefined,
        days: days ? parseInt(days.toString().replace(/[^\d]/g, "")) : undefined,
        type,
        description,
        status,
      },
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId,
      module: "PERSONNEL",
      action: "UPDATE",
      recordId: id,
      oldValue: oldData,
      newValue: updatedLeave,
      description: `İzin kaydı güncellendi. Durum: ${status || oldData.status}`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json(updatedLeave);
  } catch (error) {
    console.error("Annual leave update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    let companyId = session.user.activeCompanyId;
    let oldData = null;

    if (companyId) {
      oldData = await prisma.annualLeave.findUnique({
        where: { id, companyId }
      });
    } else {
      // Find record and verify access
      oldData = await prisma.annualLeave.findUnique({ where: { id } });
      if (oldData) {
        // Verify access if not SUPER_ADMIN
        if (session.user.role !== "SUPER_ADMIN") {
          const hasAccess = await prisma.companyUser.findUnique({
            where: {
              userId_companyId: {
                userId: session.user.id,
                companyId: oldData.companyId
              }
            }
          });
          
          if (!hasAccess) oldData = null;
        }
        
        if (oldData) {
          companyId = oldData.companyId;
        }
      }
    }

    if (!oldData) {
      return NextResponse.json({ error: "İzin kaydı bulunamadı" }, { status: 404 });
    }

    await prisma.annualLeave.delete({
      where: { id },
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId,
      module: "PERSONNEL",
      action: "DELETE",
      recordId: id,
      oldValue: oldData,
      description: "İzin kaydı silindi.",
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Annual leave delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
