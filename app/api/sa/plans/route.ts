import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const plans = await prisma.subscriptionPlan.findMany({
      orderBy: { createdAt: "desc" },
    });

    const serialized = plans.map(p => ({
      ...p,
      price: Number(p.price)
    }));

    return NextResponse.json(serialized);
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { 
      name, price, currency, interval, companyLimit, personnelLimit, 
      reconciliationLimit, emailLimit, whatsappLimit, features,
      canUseWhatsApp, canUseCustomMail, canUseMaturityTracking, canUseSmartComparison
    } = body;

    const plan = await prisma.subscriptionPlan.create({
      data: {
        name,
        price: parseFloat(price.toString()),
        currency: currency || "TRY",
        interval: interval || "MONTHLY",
        companyLimit: parseInt(companyLimit.toString()),
        personnelLimit: parseInt(personnelLimit.toString()),
        reconciliationLimit: parseInt(reconciliationLimit.toString()),
        emailLimit: parseInt((emailLimit || 1000).toString()),
        whatsappLimit: parseInt((whatsappLimit || 100).toString()),
        canUseWhatsApp: !!canUseWhatsApp,
        canUseCustomMail: !!canUseCustomMail,
        canUseMaturityTracking: !!canUseMaturityTracking,
        canUseSmartComparison: !!canUseSmartComparison,
        features,
      },
    });

    return NextResponse.json({
      ...plan,
      price: Number(plan.price)
    });
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
