import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ companyId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { companyId } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user has access to this company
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

    const personnel = await prisma.companyUser.findMany({
      where: { companyId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json(personnel);
  } catch (error) {
    console.error("[PERSONNEL_GET]", error);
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
    const { companyId } = await params;
    const { email, password, role, canAdd, canEdit, canDelete, canManageCompany, menuAccess, companyIds } = await req.json();

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!email || !password) {
      return NextResponse.json({ error: "E-posta ve şifre gereklidir" }, { status: 400 });
    }

    // Check if user is owner or admin of the company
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

    // Find or create the user to be added as personnel
    let targetUser = await prisma.user.findUnique({ where: { email } });
    const hashedPassword = await bcrypt.hash(password, 10);

    if (!targetUser) {
      // If user doesn't exist, create a new user
      targetUser = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name: email.split('@')[0], // Use part of email as name
          role: "USER",
        }
      });
    }

    // Use provided companyIds or default to current companyId
    const targetCompanyIds = (companyIds && companyIds.length > 0) ? companyIds : [companyId];

    // Create CompanyUser records for each company
    const results = [];
    for (const cId of targetCompanyIds) {
      // Check if user is already in this company
      const existing = await prisma.companyUser.findUnique({
        where: {
          userId_companyId: {
            userId: targetUser.id,
            companyId: cId,
          }
        }
      });

      if (!existing) {
        const cp = await prisma.companyUser.create({
          data: {
            userId: targetUser.id,
            companyId: cId,
            role,
            canAdd,
            canEdit,
            canDelete,
            canManageCompany,
            menuAccess,
          },
        });
        results.push(cp);
      }
    }

    return NextResponse.json(results[0] || { success: true });
  } catch (error) {
    console.error("[PERSONNEL_POST]", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
