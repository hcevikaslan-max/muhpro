import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;

    const templates = await prisma.documentTemplate.findMany({
      where: { 
        OR: [
          { companyId: companyId },
          { companyId: null }
        ]
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Fetch templates error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.activeCompanyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, type, content, description } = await req.json();

    if (!name || !content) {
      return NextResponse.json({ error: "Name and content are required" }, { status: 400 });
    }

    // Check if a template with the same name already exists for this company
    const existing = await prisma.documentTemplate.findFirst({
      where: {
        companyId: session.user.activeCompanyId,
        name: name,
      },
    });

    let template;
    if (existing) {
      // Update existing
      template = await prisma.documentTemplate.update({
        where: { id: existing.id },
        data: {
          content,
          description,
          type: type || existing.type, // Update type if provided
        },
      });
    } else {
      // Create new
      template = await prisma.documentTemplate.create({
        data: {
          name,
          content,
          description,
          type: type || "SALARY_ATTACHMENT",
          companyId: session.user.activeCompanyId,
        },
      });
    }

    return NextResponse.json(template);
  } catch (error) {
    console.error("Create template error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.activeCompanyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Verify ownership before deleting
    const template = await prisma.documentTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    if (template.companyId !== session.user.activeCompanyId) {
      return NextResponse.json({ error: "You can only delete your own company templates" }, { status: 403 });
    }

    await prisma.documentTemplate.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete template error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
