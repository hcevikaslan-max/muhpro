import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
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
    const { type, amount, date, description } = body;

    if (!type || !amount || !date) {
      return NextResponse.json({ error: "Eksik alanlar var" }, { status: 400 });
    }

    const attachment = await prisma.salaryAttachment.findUnique({
      where: { id },
    });

    if (!attachment) {
      return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });
    }

    const amountValue = parseFloat(amount);
    let newRemainingAmount = Number(attachment.remainingAmount);

    if (type === "PAYMENT") {
      newRemainingAmount -= amountValue;
      await prisma.salaryAttachmentPayment.create({
        data: {
          salaryAttachmentId: id,
          amount: amountValue,
          paymentDate: new Date(date),
          description,
        },
      });
    } else if (type === "INTEREST") {
      newRemainingAmount += amountValue;
      await prisma.salaryAttachmentInterest.create({
        data: {
          salaryAttachmentId: id,
          amount: amountValue,
          interestDate: new Date(date),
          description,
        },
      });
    }

    const updatedAttachment = await prisma.salaryAttachment.update({
      where: { id },
      data: {
        remainingAmount: newRemainingAmount,
        status: newRemainingAmount <= 0 ? "COMPLETED" : attachment.status,
      },
      include: {
        payments: { orderBy: { paymentDate: "desc" } },
        interests: { orderBy: { interestDate: "desc" } },
        personnel: {
          select: {
            name: true,
            tcNo: true
          }
        },
      },
    });

    // Serialize Decimal fields
    const serialized = {
      ...updatedAttachment,
      totalAmount: Number(updatedAttachment.totalAmount),
      monthlyAmount: Number(updatedAttachment.monthlyAmount),
      remainingAmount: Number(updatedAttachment.remainingAmount),
      payments: updatedAttachment.payments.map(p => ({
        ...p,
        amount: Number(p.amount)
      })),
      interests: updatedAttachment.interests.map(i => ({
        ...i,
        amount: Number(i.amount)
      }))
    };

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("Transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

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
    const attachment = await prisma.salaryAttachment.findUnique({
      where: { id },
      include: {
        payments: { orderBy: { paymentDate: "desc" } },
        interests: { orderBy: { interestDate: "desc" } },
      },
    });

    if (!attachment) {
      return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });
    }

    // Serialize Decimal fields
    const serialized = {
      ...attachment,
      totalAmount: Number(attachment.totalAmount),
      monthlyAmount: Number(attachment.monthlyAmount),
      remainingAmount: Number(attachment.remainingAmount),
      payments: attachment.payments.map(p => ({
        ...p,
        amount: Number(p.amount)
      })),
      interests: attachment.interests.map(i => ({
        ...i,
        amount: Number(i.amount)
      }))
    };

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("Fetch transactions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
