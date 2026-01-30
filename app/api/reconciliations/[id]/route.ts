import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const reconciliation = await prisma.reconciliation.findUnique({
      where: { id },
      include: {
        sender: true,
        receiver: true,
      },
    });

    if (!reconciliation) {
      return NextResponse.json({ error: "Reconciliation not found" }, { status: 404 });
    }

    // Check if the user's company is either the sender or receiver
    const companyId = session.user.activeCompanyId;
    if (reconciliation.senderId !== companyId && reconciliation.receiverId !== companyId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Mark as viewed by admin if sender is viewing and there is a response
    if (reconciliation.senderId === companyId && reconciliation.respondedAt && !reconciliation.viewedByAdminAt) {
      await prisma.reconciliation.update({
        where: { id: reconciliation.id },
        data: { viewedByAdminAt: new Date() }
      });
    }

    const serializedReconciliation = {
      ...reconciliation,
      amount: reconciliation.amount ? Number(reconciliation.amount) : 0,
    };

    return NextResponse.json(serializedReconciliation);
  } catch (error) {
    console.error("Reconciliation fetch error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { status, rejectionReason, whatsappSentAt, emailSentAt } = body;

    const reconciliation = await prisma.reconciliation.findUnique({
      where: { id },
    });

    if (!reconciliation) {
      return NextResponse.json({ error: "Reconciliation not found" }, { status: 404 });
    }

    const companyId = session.user.activeCompanyId;

    // Internal updates (tracking)
    if (whatsappSentAt || emailSentAt) {
      if (reconciliation.senderId !== companyId) {
        return NextResponse.json({ error: "Only the sender can update tracking info" }, { status: 403 });
      }

      const updateData: any = {};
      if (whatsappSentAt) updateData.whatsappSentAt = new Date(whatsappSentAt);
      if (emailSentAt) updateData.emailSentAt = new Date(emailSentAt);

      const updated = await prisma.reconciliation.update({
        where: { id },
        data: updateData
      });

      return NextResponse.json(updated);
    }

    // Only the receiver can update the status to APPROVED or REJECTED or DISCREPANCY
    if (reconciliation.receiverId !== companyId && status !== "DISCREPANCY") {
      return NextResponse.json({ error: "Only the receiver can update status" }, { status: 403 });
    }

    const updateData: {
      status: "PENDING" | "APPROVED" | "REJECTED" | "DISCREPANCY";
      approvedAt?: Date;
      rejectedAt?: Date;
      rejectionReason?: string;
    } = { status };
    
    if (status === "APPROVED") updateData.approvedAt = new Date();
    if (status === "REJECTED") {
      updateData.rejectedAt = new Date();
      updateData.rejectionReason = rejectionReason;
    }

    const updated = await prisma.reconciliation.update({
      where: { id },
      data: updateData,
      include: {
        sender: true,
        receiver: true,
      },
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId: companyId,
      module: "RECONCILIATION",
      action: "UPDATE",
      recordId: updated.id,
      oldValue: reconciliation,
      newValue: updated,
      description: `Mutabakat durumu ${status} olarak güncellendi.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    const serializedReconciliation = {
      ...updated,
      amount: updated.amount ? Number(updated.amount) : 0,
    };

    return NextResponse.json(serializedReconciliation);
  } catch (error) {
    console.error("Reconciliation update error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
