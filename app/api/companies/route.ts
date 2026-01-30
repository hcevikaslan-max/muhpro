import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  console.log("POST request received for company creation");
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await req.json();
    const { name, companyCode, taxNumber, taxOffice, tradeRegistryNo, mersisNo, city, address, phone, email, web, stampUrl, signatureUrl } = body;

    if (!name) {
      return NextResponse.json({ error: "İsim zorunludur" }, { status: 400 });
    }

    // Check if company with this tax number already exists
    let normalizedTaxNumber = null;
    if (taxNumber) {
      normalizedTaxNumber = taxNumber.toString().trim() || null;
      if (normalizedTaxNumber) {
        const existingCompany = await prisma.company.findUnique({
          where: { taxNumber: normalizedTaxNumber },
        });

        if (existingCompany) {
          return NextResponse.json({ error: "Bu vergi numarası ile kayıtlı bir şirket zaten var" }, { status: 400 });
        }
      }
    }

    // Check if company code is already used
    let normalizedCompanyCode = null;
    if (companyCode) {
      normalizedCompanyCode = companyCode.toString().trim() || null;
      if (normalizedCompanyCode) {
        const existingCode = await prisma.company.findUnique({
          where: { companyCode: normalizedCompanyCode },
        });

        if (existingCode) {
          return NextResponse.json({ error: "Bu firma kodu zaten kullanımda" }, { status: 400 });
        }
      }
    }

    // Check subscription limits - Defaulting to 100 for now to avoid blockers
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { 
        subscription: true,
        companies: true 
      }
    });

    if (!user) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
    }

    const companyLimit = user.subscription?.companyLimit || 100;
    const ownedCompaniesCount = user.companies.filter(c => c.role === "OWNER").length;

    if (ownedCompaniesCount >= companyLimit) {
      return NextResponse.json({ 
        error: `Şirket limitinize ulaştınız (${companyLimit}). Lütfen paketinizi yükseltin.` 
      }, { status: 403 });
    }

    const company = await prisma.company.create({
      data: {
        name: name.trim(),
        companyCode: normalizedCompanyCode,
        taxNumber: normalizedTaxNumber,
        taxOffice,
        tradeRegistryNo,
        mersisNo,
        city,
        address,
        phone,
        email,
        web,
        stampUrl,
        signatureUrl,
        users: {
          create: {
            userId: userId,
            role: "OWNER",
            canAdd: true,
            canEdit: true,
            canDelete: true,
          },
        },
      },
    });

    // If this is the user's first company OR they don't have an active company, set it as active
    if (!user.activeCompanyId) {
      await prisma.user.update({
        where: { id: userId },
        data: { activeCompanyId: company.id },
      });
    }

    return NextResponse.json({
      ...company,
      isFirstCompany: !user.activeCompanyId
    });
  } catch (error) {
    console.error("Company creation error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const userRole = (session.user as any).role;
    
    // Check if user has "canManageCompany" permission in ANY company
    const hasGlobalAccess = userRole === "SUPER_ADMIN" || await prisma.companyUser.findFirst({
      where: {
        userId,
        canManageCompany: true
      }
    });

    const companies = await prisma.company.findMany({
      where: hasGlobalAccess ? {} : {
        users: {
          some: {
            userId: userId,
          },
        },
      },
      include: {
        users: {
          where: {
            userId: userId,
          },
        },
      },
      orderBy: {
        name: 'asc'
      }
    });

    return NextResponse.json(companies);
  } catch (error) {
    console.error("Companies fetch error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
