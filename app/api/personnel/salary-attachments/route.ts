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
    if (!companyId) {
      return NextResponse.json({ error: "No active company" }, { status: 400 });
    }

    const attachments = await prisma.salaryAttachment.findMany({
      where: { companyId },
      include: {
        personnel: {
          select: {
            name: true,
            tcNo: true,
            salary: true
          }
        },
        payments: {
          orderBy: { paymentDate: "desc" }
        },
        interests: {
          orderBy: { interestDate: "desc" }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    // Serialize Decimal fields
    const serialized = attachments.map(item => ({
      ...item,
      totalAmount: Number(item.totalAmount),
      monthlyAmount: Number(item.monthlyAmount),
      remainingAmount: Number(item.remainingAmount),
      payments: item.payments.map(p => ({
        ...p,
        amount: Number(p.amount)
      })),
      interests: item.interests.map(i => ({
        ...i,
        amount: Number(i.amount)
      })),
      personnel: {
        ...item.personnel,
        salary: item.personnel.salary ? Number(item.personnel.salary) : null
      }
    }));

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("Salary attachments fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    if (!companyId) {
      return NextResponse.json({ error: "No active company" }, { status: 400 });
    }

    const body = await req.json();
    const { 
      personnelId, 
      executionFileNo, 
      executionOffice,
      creditorName, 
      totalAmount, 
      monthlyAmount,
      status,
      notes,
      executionQueue 
    } = body;

    const parseAmount = (val: any) => {
      if (val === undefined || val === null || val === "") return 0;
      let strVal = val.toString().trim();
      strVal = strVal.replace(/[^\d,.-]/g, "");
      if (strVal === "") return 0;
      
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
      return isNaN(parsed) ? 0 : parsed;
    };

    const parsedTotalAmount = parseAmount(totalAmount);
    const parsedMonthlyAmount = parseAmount(monthlyAmount);

    if (!personnelId || !executionFileNo || !creditorName || totalAmount === undefined) {
      return NextResponse.json({ error: "Eksik alanlar var" }, { status: 400 });
    }

    const attachment = await prisma.salaryAttachment.create({
      data: {
        personnelId,
        executionFileNo,
        executionOffice,
        creditorName,
        totalAmount: parsedTotalAmount,
        monthlyAmount: parsedMonthlyAmount,
        remainingAmount: parsedTotalAmount,
        status: status || "ACTIVE",
        notes,
        executionQueue: executionQueue || [],
        companyId
      },
      include: {
        personnel: {
          select: {
            name: true,
            tcNo: true,
            salary: true
          }
        }
      }
    });

    const serialized = {
      ...attachment,
      totalAmount: Number(attachment.totalAmount),
      monthlyAmount: Number(attachment.monthlyAmount),
      remainingAmount: Number(attachment.remainingAmount),
      personnel: {
        ...attachment.personnel,
        salary: attachment.personnel.salary ? Number(attachment.personnel.salary) : null
      }
    };

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("Salary attachment create error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
