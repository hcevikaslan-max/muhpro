import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.activeCompanyId) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const settings = await prisma.mailSettings.findUnique({
    where: { companyId: session.user.activeCompanyId },
  });

  return NextResponse.json(settings || {});
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.activeCompanyId) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const body = await req.json();
  const { smtpHost, smtpPort, smtpUser, smtpPass, fromEmail, fromName } = body;

  const settings = await prisma.mailSettings.upsert({
    where: { companyId: session.user.activeCompanyId },
    update: { smtpHost, smtpPort: parseInt(smtpPort), smtpUser, smtpPass, fromEmail, fromName },
    create: {
      companyId: session.user.activeCompanyId,
      smtpHost,
      smtpPort: parseInt(smtpPort),
      smtpUser,
      smtpPass,
      fromEmail,
      fromName,
    },
  });

  return NextResponse.json(settings);
}
