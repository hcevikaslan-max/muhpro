import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");

    const parameters = await prisma.systemParameter.findMany({
      where: category ? { category } : undefined,
      orderBy: { key: "asc" },
    });

    return NextResponse.json(parameters);
  } catch (error) {
    console.error("[SYSTEM_PARAMETERS_GET]", error);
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
    const { key, value, description, category } = body;

    if (!key || value === undefined) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const parameter = await prisma.systemParameter.upsert({
      where: { key },
      update: {
        value,
        description,
        category: category || "General",
      },
      create: {
        key,
        value,
        description,
        category: category || "General",
      },
    });

    return NextResponse.json(parameter);
  } catch (error) {
    console.error("[SYSTEM_PARAMETERS_POST]", error);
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
    const key = searchParams.get("key");

    if (!key) {
      return new NextResponse("Missing key", { status: 400 });
    }

    await prisma.systemParameter.delete({
      where: { key },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[SYSTEM_PARAMETERS_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
