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

    const { searchParams } = new URL(req.url);
    const companyId = session.user.activeCompanyId;

    if (!companyId) {
      return NextResponse.json({ error: "Active company not found" }, { status: 400 });
    }

    const personnel = await prisma.personnel.findMany({
      where: {
        companyId,
      },
      select: {
        id: true,
        name: true,
        tcNo: true,
        salary: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(personnel);
  } catch (error) {
    console.error("Search personnel error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
