import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const PARAM_KEY = "GLOBAL_SMTP_SETTINGS";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const param = await prisma.systemParameter.findUnique({
      where: { key: PARAM_KEY }
    });

    return NextResponse.json(param?.value || {});
  } catch (error) {
    console.error("[SA_MAIL_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();

    // Upsert the system parameter
    await prisma.systemParameter.upsert({
      where: { key: PARAM_KEY },
      update: {
        value: body,
        updatedAt: new Date()
      },
      create: {
        key: PARAM_KEY,
        value: body,
        category: "Mail",
        description: "Global SMTP settings for system-wide emails"
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[SA_MAIL_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
