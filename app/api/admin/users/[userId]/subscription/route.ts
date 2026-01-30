import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyLimit, planName } = await req.json();
    const { userId } = await params;

    const subscription = await prisma.subscription.upsert({
      where: { userId },
      update: {
        companyLimit: parseInt(companyLimit),
        planName,
      },
      create: {
        userId,
        companyLimit: parseInt(companyLimit),
        planName,
      },
    });

    return NextResponse.json(subscription);
  } catch (error) {
    console.error("[ADMIN_SUBSCRIPTION_PATCH]", error);
    return NextResponse.json({ 
      error: "Internal Error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
