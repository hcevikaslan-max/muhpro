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

    const companyId = session.user.activeCompanyId;

    // Users can see global salary attachment templates and their company's templates
    const whereClause: any = {
      type: "SALARY_ATTACHMENT",
      OR: [
        { companyId: null }
      ]
    };

    if (companyId) {
      whereClause.OR.push({ companyId: companyId });
    }

    const templates = await prisma.documentTemplate.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        description: true,
        content: true 
      },
      orderBy: {
        name: "asc"
      }
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Shared templates fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
