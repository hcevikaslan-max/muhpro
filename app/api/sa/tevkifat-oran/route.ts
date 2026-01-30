import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const orans = await prisma.tevkifatOran.findMany({
      orderBy: { order: "asc" },
    });
    return NextResponse.json(orans);
  } catch (error) {
    console.error("[TEVKIFAT_ORAN_GET]", error);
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
    const { oran, order } = body;

    if (!oran) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const tevkifatOran = await prisma.tevkifatOran.upsert({
      where: { oran },
      update: { order: order || 0 },
      create: { oran, order: order || 0 },
    });

    return NextResponse.json(tevkifatOran);
  } catch (error) {
    console.error("[TEVKIFAT_ORAN_POST]", error);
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

    await prisma.tevkifatOran.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[TEVKIFAT_ORAN_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
