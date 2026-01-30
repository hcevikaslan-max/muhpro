import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { userId } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Optional: Check if the requester has permission to see this user's companies
    // For now, allow any authenticated user (who can already see personnel)

    const assignments = await prisma.companyUser.findMany({
      where: { userId },
      select: {
        companyId: true,
        role: true,
      },
    });

    return NextResponse.json(assignments);
  } catch (error) {
    console.error("[USER_COMPANIES_FETCH_ERROR]", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
