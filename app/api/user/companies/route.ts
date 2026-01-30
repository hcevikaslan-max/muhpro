import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const userRole = session.user.role;

    // Check if user has "canManageCompany" permission in ANY company
    const hasGlobalAccess = userRole === "SUPER_ADMIN" || await prisma.companyUser.findFirst({
      where: {
        userId,
        canManageCompany: true
      }
    });

    let companies;
    if (hasGlobalAccess) {
      // If global access, return all companies
      companies = await prisma.company.findMany({
        orderBy: { name: 'asc' }
      });
    } else {
      // Otherwise only return companies they are a member of
      const userCompanies = await prisma.companyUser.findMany({
        where: { userId },
        include: {
          company: true,
        },
        orderBy: {
          company: {
            name: 'asc'
          }
        }
      });
      companies = userCompanies.map((uc) => uc.company);
    }

    return NextResponse.json(companies);
  } catch (error) {
    console.error("[USER_COMPANIES_GET]", error);
    return NextResponse.json({ 
      error: "Internal Error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
