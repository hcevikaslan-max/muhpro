import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const templates = await prisma.documentTemplate.findMany({
      where: {
        companyId: null,
        type: {
          in: ["SALARY_ATTACHMENT", "ANNUAL_LEAVE"]
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Templates fetch error:", error);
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
    const { name, content, description } = body;

    if (!name || !content) {
      return NextResponse.json({ error: "Name and content are required" }, { status: 400 });
    }

    // Find by ID if provided, otherwise find by name for global templates
    let existing;
    if (body.id) {
      existing = await prisma.documentTemplate.findUnique({
        where: { id: body.id }
      });
    } else {
      existing = await prisma.documentTemplate.findFirst({
        where: { name, companyId: null, type: "SALARY_ATTACHMENT" }
      });
    }

    if (existing) {
      const updated = await prisma.documentTemplate.update({
        where: { id: existing.id },
        data: { 
          name,
          content, 
          description, 
          updatedAt: new Date() 
        }
      });
      return NextResponse.json(updated);
    } else {
      const created = await prisma.documentTemplate.create({
        data: {
          name,
          type: "SALARY_ATTACHMENT",
          content,
          description,
          companyId: null
        }
      });
      return NextResponse.json(created);
    }
  } catch (error) {
    console.error("Template save error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    await prisma.documentTemplate.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Template delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
