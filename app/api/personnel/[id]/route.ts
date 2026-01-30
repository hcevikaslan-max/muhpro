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

    let companyId = session.user.activeCompanyId;

    if (!companyId) {
      if ((session.user as any).role === "SUPER_ADMIN") {
        const ownerCompany = await prisma.companyUser.findFirst({
          where: { userId: session.user.id, role: "OWNER" },
          select: { companyId: true }
        });
        if (ownerCompany) {
          companyId = ownerCompany.companyId;
          await prisma.user.update({
            where: { id: session.user.id },
            data: { activeCompanyId: companyId }
          });
        } else {
          return NextResponse.json({ error: "Aktif şirket bulunamadı" }, { status: 400 });
        }
      } else {
        return NextResponse.json({ error: "Aktif şirket bulunamadı" }, { status: 400 });
      }
    }

    const { id } = await params;
    const data = await req.json();

    // Fetch old data for logging
    const oldData = await prisma.personnel.findFirst({
      where: { id }
    });

    if (!oldData) {
      return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });
    }

    // Permission check: Either same company or SUPER_ADMIN
    if (session.user.role !== "SUPER_ADMIN" && oldData.companyId !== companyId) {
        return NextResponse.json({ error: "Bu personeli güncelleme yetkiniz yok" }, { status: 403 });
    }

    // Prepare data for update (v2)
    const { 
      id: _id, 
      createdAt, 
      updatedAt, 
      company, 
      salaryAttachments, 
      password,
      ...updateData 
    } = data;
    
    // Convert dates if they exist
    const parseDate = (val: any) => {
      if (!val || val === "") return null;
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    };

    if (updateData.startDate !== undefined) {
      const d = parseDate(updateData.startDate);
      if (d) updateData.startDate = d;
      else delete updateData.startDate;
    }
    
    if (updateData.endDate !== undefined) {
      const d = parseDate(updateData.endDate);
      if (d) updateData.endDate = d;
      else delete updateData.endDate;
    }
    
    if (updateData.contractDate !== undefined) {
      const d = parseDate(updateData.contractDate);
      if (d) updateData.contractDate = d;
      else delete updateData.contractDate;
    }
    
    // Convert salary to number
    if (updateData.salary !== undefined && updateData.salary !== null && updateData.salary !== "") {
      let strVal = updateData.salary.toString().trim();
      strVal = strVal.replace(/[^\d,.-]/g, "");
      
      if (strVal !== "") {
        if (strVal.includes(".") && strVal.includes(",")) {
          strVal = strVal.replace(/\./g, "").replace(",", ".");
        } else if (strVal.includes(",")) {
          const parts = strVal.split(",");
          if (parts[parts.length - 1].length <= 2) {
            strVal = strVal.replace(",", ".");
          } else {
            strVal = strVal.replace(",", "");
          }
        }
        const parsedSalary = parseFloat(strVal);
        updateData.salary = isNaN(parsedSalary) ? null : parsedSalary;
      } else {
        updateData.salary = null;
      }
    } else if (updateData.salary === "") {
      updateData.salary = null;
    }

    const updated = await prisma.personnel.update({
      where: { 
        id
      },
      data: updateData,
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId,
      module: "PERSONNEL",
      action: "UPDATE",
      recordId: updated.id,
      oldValue: oldData,
      newValue: updated,
      description: `${updated.name} isimli personel bilgileri güncellendi.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    const serializedPersonnel = {
      ...updated,
      salary: updated.salary ? Number(updated.salary) : null,
    };

    return NextResponse.json(serializedPersonnel);
  } catch (error) {
    console.error("Personnel update error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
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

    let companyId = session.user.activeCompanyId;

    if (!companyId) {
      if ((session.user as any).role === "SUPER_ADMIN") {
        const ownerCompany = await prisma.companyUser.findFirst({
          where: { userId: session.user.id, role: "OWNER" },
          select: { companyId: true }
        });
        if (ownerCompany) {
          companyId = ownerCompany.companyId;
          await prisma.user.update({
            where: { id: session.user.id },
            data: { activeCompanyId: companyId }
          });
        } else {
          return NextResponse.json({ error: "Aktif şirket bulunamadı" }, { status: 400 });
        }
      } else {
        return NextResponse.json({ error: "Aktif şirket bulunamadı" }, { status: 400 });
      }
    }

    const { id } = await params;

    // Fetch old data for logging
    const oldData = await prisma.personnel.findFirst({
      where: { id, companyId }
    });

    if (!oldData && session.user.role !== "SUPER_ADMIN") {
        return NextResponse.json({ error: "Personel bulunamadı veya yetkiniz yok" }, { status: 404 });
    }

    await prisma.personnel.delete({
      where: { 
        id
      },
    });

    // Audit Log
    if (oldData) {
      await createLog({
        userId: session.user.id,
        companyId,
        module: "PERSONNEL",
        action: "DELETE",
        recordId: id,
        oldValue: oldData,
        description: `${oldData.name} isimli personel silindi.`,
        userAgent: req.headers.get("user-agent") || undefined,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Personnel delete error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
