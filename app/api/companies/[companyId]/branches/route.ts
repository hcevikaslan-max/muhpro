import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ companyId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId } = await params;

    const branches = await prisma.branch.findMany({
      where: {
        companyId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(branches);
  } catch (error) {
    console.error("Fetch branches error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ companyId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId } = await params;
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

    const branch = await prisma.branch.create({
      data: {
        name,
        branchCode,
        address,
        city,
        personnelContractUrl,
        kepContractUrl,
        companyId,
      },
    });

    return NextResponse.json(branch);
  } catch (error) {
    console.error("Create branch error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
