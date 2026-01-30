import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { randomBytes } from "crypto";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    if (!companyId) {
      return NextResponse.json({ error: "Company not selected" }, { status: 400 });
    }

    const apiKey = `sk_live_${randomBytes(24).toString("hex")}`;

    await prisma.company.update({
      where: { id: companyId },
      data: { apiKey }
    });

    return NextResponse.json({ apiKey });
  } catch (error) {
    console.error("API Key generation error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: Request) {
    try {
      const session = await getServerSession(authOptions);
  
      if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
  
      const companyId = session.user.activeCompanyId;
      if (!companyId) {
        return NextResponse.json({ error: "Company not selected" }, { status: 400 });
      }
  
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { apiKey: true }
      });
  
      return NextResponse.json({ apiKey: company?.apiKey });
    } catch (error) {
      console.error("API Key fetch error:", error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  }
