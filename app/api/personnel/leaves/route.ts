import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    
    const where: any = {};
    if (companyId) {
      where.companyId = companyId;
    } else {
      if (session.user.role !== "SUPER_ADMIN") {
        const userCompanies = await prisma.companyUser.findMany({
          where: { userId: session.user.id },
          select: { companyId: true }
        });
        const companyIds = userCompanies.map(uc => uc.companyId);
        
        if (companyIds.length === 0) {
          return NextResponse.json([]);
        }
        
        where.companyId = { in: companyIds };
      }
    }

    const leaves = await prisma.annualLeave.findMany({
      where,
      include: {
        personnel: {
          select: {
            name: true,
            tcNo: true,
            address: true,
            phone: true,
            branchCode: true
          }
        }
      },
      orderBy: { startDate: "desc" }
    });

    // Fetch branches to get branch addresses
    const branchWhere: any = {};
    if (companyId) {
      branchWhere.companyId = companyId;
    } else if (where.companyId) {
      branchWhere.companyId = where.companyId;
    }

    const branches = await prisma.branch.findMany({
      where: branchWhere
    });

    // Transform data for the frontend
    const formattedLeaves = leaves.map(leave => {
      const branch = branches.find(b => b.branchCode === leave.personnel.branchCode);
      return {
        id: leave.id,
        personnelId: leave.personnelId,
        personnelName: leave.personnel.name,
        tcNo: leave.personnel.tcNo,
        personnelAddress: leave.personnel.address || "",
        personnelPhone: leave.personnel.phone || "",
        branchAddress: branch?.address || "",
        startDate: leave.startDate.toISOString().split('T')[0],
        endDate: leave.endDate.toISOString().split('T')[0],
        days: leave.days,
        type: leave.type,
        status: leave.status,
        description: leave.description
      };
    });

    return NextResponse.json(formattedLeaves);
  } catch (error) {
    console.error("Annual leave fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let companyId = session.user.activeCompanyId;
    
    const body = await req.json();
    const { personnelId, startDate, endDate, days, type, description, status } = body;

    const parseDate = (val: any) => {
      if (!val || val === "") return null;
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    };

    const parsedStartDate = parseDate(startDate);
    const parsedEndDate = parseDate(endDate);

    if (!personnelId || !parsedStartDate || !parsedEndDate || !days) {
      return NextResponse.json({ error: "Eksik veya geçersiz bilgi: Personel, geçerli başlangıç/bitiş tarihi ve gün sayısı zorunludur." }, { status: 400 });
    }

    if (!companyId) {
      // Find personnel's company
      const personnel = await prisma.personnel.findUnique({
        where: { id: personnelId },
        select: { companyId: true }
      });

      if (!personnel) {
        return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });
      }

      companyId = personnel.companyId;

      // Verify access if not SUPER_ADMIN
      if (session.user.role !== "SUPER_ADMIN") {
        const hasAccess = await prisma.companyUser.findUnique({
          where: {
            userId_companyId: {
              userId: session.user.id,
              companyId
            }
          }
        });

        if (!hasAccess) {
          return NextResponse.json({ error: "Bu şirket için işlem yapma yetkiniz yok" }, { status: 403 });
        }
      }
    }

    const leave = await prisma.annualLeave.create({
      data: {
        personnelId,
        companyId,
        startDate: parsedStartDate,
        endDate: parsedEndDate,
        days: parseInt(days.toString().replace(/[^\d]/g, "")) || 0,
        type: type || "Yıllık İzin",
        description: description || null,
        status: status || "Pending"
      },
      include: {
        personnel: {
          select: {
            name: true
          }
        }
      }
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId,
      module: "PERSONNEL",
      action: "CREATE",
      recordId: leave.id,
      newValue: leave,
      description: `${leave.personnel.name} için ${leave.days} günlük izin kaydı oluşturuldu.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json(leave);
  } catch (error) {
    console.error("Annual leave creation error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
