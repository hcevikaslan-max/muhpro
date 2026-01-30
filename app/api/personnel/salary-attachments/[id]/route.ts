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

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { 
      executionFileNo, 
      creditorName, 
      totalAmount, 
      monthlyAmount,
      remainingAmount,
      status,
      notes,
      executionQueue,
      executionOffice 
    } = body;

    const parseAmount = (val: any) => {
      if (val === undefined || val === null || val === "") return undefined;
      let strVal = val.toString().trim();
      strVal = strVal.replace(/[^\d,.-]/g, "");
      if (strVal === "") return undefined;
      
      if (strVal.includes(".") && strVal.includes(",")) {
        strVal = strVal.replace(/\./g, "").replace(",", ".");
      } else if (strVal.includes(",")) {
        const parts = strVal.split(",");
        if (parts[parts.length - 1].length <= 2) {
          strVal = strVal.replace(",", ".");
        } else {
          strVal = strVal.replace(",", "");
        }
      }
      const parsed = parseFloat(strVal);
      return isNaN(parsed) ? undefined : parsed;
    };

    const attachment = await prisma.salaryAttachment.update({
      where: { id },
      data: {
        executionFileNo,
        creditorName,
        totalAmount: parseAmount(totalAmount),
        monthlyAmount: parseAmount(monthlyAmount),
        remainingAmount: parseAmount(remainingAmount),
        status,
        notes,
        executionQueue: executionQueue !== undefined ? executionQueue : undefined,
        executionOffice
      },
      include: {
        personnel: {
          select: {
            name: true,
            tcNo: true
          }
        }
      }
    });

    const serialized = {
      ...attachment,
      totalAmount: Number(attachment.totalAmount),
      monthlyAmount: Number(attachment.monthlyAmount),
      remainingAmount: Number(attachment.remainingAmount),
    };

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("Salary attachment update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await prisma.salaryAttachment.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Salary attachment delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
