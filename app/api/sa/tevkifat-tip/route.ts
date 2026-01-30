import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const tips = await prisma.tevkifatTip.findMany({
      orderBy: { tip: "asc" },
    });
    return NextResponse.json(tips);
  } catch (error) {
    console.error("[TEVKIFAT_TIP_GET]", error);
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
    const { tip, code } = body;

    if (!tip) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const tevkifatTip = await prisma.tevkifatTip.upsert({
      where: { tip },
      update: { code },
      create: { tip, code },
    });

    return NextResponse.json(tevkifatTip);
  } catch (error) {
    console.error("[TEVKIFAT_TIP_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new NextResponse("Missing id", { status: 400 });
    }

    await prisma.tevkifatTip.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[TEVKIFAT_TIP_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
