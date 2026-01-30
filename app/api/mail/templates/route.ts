import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.activeCompanyId) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const templates = await prisma.mailTemplate.findMany({
    where: { companyId: session.user.activeCompanyId },
  });

  return NextResponse.json(templates);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.activeCompanyId) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const body = await req.json();
  const { name, subject, body: content, type } = body;

  const template = await prisma.mailTemplate.upsert({
    where: {
      companyId_type: {
        companyId: session.user.activeCompanyId,
        type: type,
      },
    },
    update: { name, subject, body: content },
    create: {
      companyId: session.user.activeCompanyId,
      name,
      subject,
      body: content,
      type,
    },
  });

  return NextResponse.json(template);
}
