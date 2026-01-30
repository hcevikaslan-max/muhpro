import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ companyId: string, branchId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, branchId } = await params;
    const userId = session.user.id;

    // Check if user has access to the company
    const companyUser = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId,
          companyId,
        },
      },
    });

    if (!companyUser || (companyUser.role !== "OWNER" && companyUser.role !== "ADMIN" && companyUser.role !== "EDITOR" && !companyUser.canManageCompany)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok." }, { status: 403 });
    }

    const body = await req.json();
    const { name, branchCode, address, city, personnelContractUrl, kepContractUrl } = body;

    if (!name) {
      return NextResponse.json({ error: "Şube adı zorunludur." }, { status: 400 });
    }

    const branch = await prisma.branch.update({
      where: {
        id: branchId,
        companyId,
      },
      data: {
        name,
        branchCode,
        address,
        city,
        personnelContractUrl,
        kepContractUrl,
      },
    });

    return NextResponse.json(branch);
  } catch (error) {
    console.error("Update branch error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ companyId: string, branchId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId, branchId } = await params;
    const userId = session.user.id;

    // Check if user has access to the company
    const companyUser = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId,
          companyId,
        },
      },
    });

    if (!companyUser || (companyUser.role !== "OWNER" && companyUser.role !== "ADMIN" && !companyUser.canManageCompany)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok." }, { status: 403 });
    }

    await prisma.branch.delete({
      where: {
        id: branchId,
        companyId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete branch error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
