import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ companyId: string, personnelId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { companyId, personnelId } = await params;
    const { password, role, canAdd, canEdit, canDelete, canManageCompany, menuAccess, companyIds } = await req.json();

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userCompany = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId: session.user.id,
          companyId: companyId,
        },
      },
    });

    if (!userCompany || (userCompany.role !== "OWNER" && userCompany.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get the target CompanyUser to find the userId
    const targetPersonnel = await prisma.companyUser.findUnique({
      where: { id: personnelId },
      include: { user: true }
    });

    if (!targetPersonnel) {
      return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });
    }

    const targetUserId = targetPersonnel.userId;

    // If password is provided, update the User record
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await prisma.user.update({
        where: { id: targetUserId },
        data: { password: hashedPassword }
      });
    }

    // Update CompanyUser records
    if (companyIds && companyIds.length > 0) {
      // 1. Get current company assignments for this user
      const currentAssignments = await prisma.companyUser.findMany({
        where: { userId: targetUserId }
      });
      const currentCompanyIds = currentAssignments.map(a => a.companyId);

      // 2. Companies to add
      const toAdd = companyIds.filter((id: string) => !currentCompanyIds.includes(id));
      
      // 3. Update existing assignments with new permissions
      // We update ALL assignments for this user to have the same permissions
      await prisma.companyUser.updateMany({
        where: { 
          userId: targetUserId,
          companyId: { in: companyIds }
        },
        data: {
          role,
          canAdd,
          canEdit,
          canDelete,
          canManageCompany,
          menuAccess,
        }
      });

      // 4. Create new assignments
      for (const cId of toAdd) {
        await prisma.companyUser.create({
          data: {
            userId: targetUserId,
            companyId: cId,
            role,
            canAdd,
            canEdit,
            canDelete,
            canManageCompany,
            menuAccess,
          }
        });
      }

      // 5. Note: We don't delete assignments here for safety, 
      // but we could if we wanted strict sync:
      // const toDelete = currentCompanyIds.filter(id => !companyIds.includes(id));
    } else {
      // Just update the single record if no companyIds provided
      await prisma.companyUser.update({
        where: { id: personnelId },
        data: {
          role,
          canAdd,
          canEdit,
          canDelete,
          canManageCompany,
          menuAccess,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PERSONNEL_PATCH]", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ companyId: string, personnelId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { companyId, personnelId } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userCompany = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId: session.user.id,
          companyId: companyId,
        },
      },
    });

    if (!userCompany || (userCompany.role !== "OWNER" && userCompany.role !== "ADMIN")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.companyUser.delete({
      where: { id: personnelId },
    });

    return NextResponse.json(null, { status: 204 });
  } catch (error) {
    console.error("[PERSONNEL_DELETE]", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
