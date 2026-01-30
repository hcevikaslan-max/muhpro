import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { 
      name, price, currency, interval, companyLimit, personnelLimit, 
      reconciliationLimit, emailLimit, whatsappLimit, isActive, features,
      canUseWhatsApp, canUseCustomMail, canUseMaturityTracking, canUseSmartComparison
    } = body;

    const plan = await prisma.subscriptionPlan.update({
      where: { id },
      data: {
        name,
        price: price ? parseFloat(price.toString()) : undefined,
        currency,
        interval,
        companyLimit: companyLimit ? parseInt(companyLimit.toString()) : undefined,
        personnelLimit: personnelLimit ? parseInt(personnelLimit.toString()) : undefined,
        reconciliationLimit: reconciliationLimit ? parseInt(reconciliationLimit.toString()) : undefined,
        emailLimit: emailLimit ? parseInt(emailLimit.toString()) : undefined,
        whatsappLimit: whatsappLimit ? parseInt(whatsappLimit.toString()) : undefined,
        canUseWhatsApp: canUseWhatsApp !== undefined ? !!canUseWhatsApp : undefined,
        canUseCustomMail: canUseCustomMail !== undefined ? !!canUseCustomMail : undefined,
        canUseMaturityTracking: canUseMaturityTracking !== undefined ? !!canUseMaturityTracking : undefined,
        canUseSmartComparison: canUseSmartComparison !== undefined ? !!canUseSmartComparison : undefined,
        isActive,
        features,
      },
    });

    return NextResponse.json({
      ...plan,
      price: Number(plan.price)
    });
  } catch (error) {
    console.error("Plan update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Check if any subscriptions are using this plan
    const subCount = await prisma.companySubscription.count({
      where: { planId: id }
    });

    if (subCount > 0) {
      return NextResponse.json({ 
        error: "Bu plana ait aktif abonelikler bulunduğu için silinemez. Önce abonelikleri başka bir plana taşıyın veya iptal edin." 
      }, { status: 400 });
    }

    await prisma.subscriptionPlan.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Plan delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
