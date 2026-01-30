
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // BA, BS, CARI, BAKİYESİZ
    const isSystem = searchParams.get("isSystem") === "true";

    if (!type) {
      return new NextResponse("Missing type parameter", { status: 400 });
    }

    let template;

    if (isSystem) {
      // Fetch only system default
      if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "ADMIN" && session.user.role !== "USER") {
         // Allow users to read system templates? Yes, for fallback.
      }
      
      template = await prisma.documentTemplate.findFirst({
        where: {
          type: "RECONCILIATION_LETTER",
          name: type,
          companyId: null,
        },
      });
    } else {
      // Fetch company specific, fallback to system
      // For company context, we need activeCompanyId
      const companyId = session.user.activeCompanyId;
      if (!companyId) {
        return new NextResponse("No active company", { status: 400 });
      }

      template = await prisma.documentTemplate.findFirst({
        where: {
          type: "RECONCILIATION_LETTER",
          name: type,
          companyId: companyId,
        },
      });

      if (!template) {
        template = await prisma.documentTemplate.findFirst({
          where: {
            type: "RECONCILIATION_LETTER",
            name: type,
            companyId: null,
          },
        });
      }
    }

    if (!template) {
      // Return default structure if nothing exists at all
      return NextResponse.json({
        shortName: `DEFAULT ${type}`,
        intro: "Şirketiniz ile Finansal Tabloların denetimi amacıyla cari hesap mutabakatı yapmak istiyoruz. Şirketiniz kayıtlarında %DONEM% tarihi itibari ile görünen Borç ve Alacak tutarını belirtilen kısıma yazarak mutabakat işlemini yapmanızı rica ederiz.",
        notes: [
          "Mutabakatsızlık durumunda, mutabakat farklarının belirlenmesi ve giderilmesi amacıyla sizinle temas kurulacaktır.",
          "Cari hesap ekstrenizi Excel dosyası olarak www.kolaymutabakat.com sitesine yüklemenizi rica ederiz."
        ]
      });
    }

    // If content is a string, try parsing it as JSON. If not JSON, wrap it.
    try {
      const content = JSON.parse(template.content);
      return NextResponse.json(content);
    } catch (e) {
      return NextResponse.json({
        shortName: template.description || type,
        intro: template.content, // Fallback if it was just text
        notes: []
      });
    }

  } catch (error) {
    console.error("[RECONCILIATION_TEMPLATE_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { type, content, isSystem } = body;

    if (!type || !content) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    let companyId = null;

    if (isSystem) {
      if (session.user.role !== "SUPER_ADMIN") {
        return new NextResponse("Unauthorized", { status: 403 });
      }
      companyId = null;
    } else {
      companyId = session.user.activeCompanyId;
      if (!companyId) {
        return new NextResponse("No active company", { status: 400 });
      }
    }

    // Check if exists
    const existing = await prisma.documentTemplate.findFirst({
      where: {
        type: "RECONCILIATION_LETTER",
        name: type,
        companyId: companyId,
      },
    });

    if (existing) {
      await prisma.documentTemplate.update({
        where: { id: existing.id },
        data: {
          content: JSON.stringify(content),
          description: content.shortName,
        },
      });
    } else {
      await prisma.documentTemplate.create({
        data: {
          type: "RECONCILIATION_LETTER",
          name: type,
          content: JSON.stringify(content),
          description: content.shortName,
          companyId: companyId,
        },
      });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("[RECONCILIATION_TEMPLATE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
