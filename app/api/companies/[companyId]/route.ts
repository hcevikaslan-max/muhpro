import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function PUT(
  req: Request,
  context: { params: any }
) {
  console.log("PUT request received for company update");
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    
    // Handle params safely for different Next.js versions
    let companyId;
    try {
      const params = await context.params;
      companyId = params.companyId;
    } catch (e) {
      console.error("Error getting companyId from params:", e);
      return NextResponse.json({ error: "Şirket ID bulunamadı" }, { status: 400 });
    }

    if (!companyId) {
      return NextResponse.json({ error: "Şirket ID geçersiz" }, { status: 400 });
    }

    console.log("Updating company:", companyId, "for user:", userId);
    
    let body;
    try {
      body = await req.json();
      console.log("Body received:", { ...body, stampUrl: body.stampUrl ? "exists" : "none" });
    } catch (e) {
      console.error("Error parsing body:", e);
      return NextResponse.json({ error: "Geçersiz veri formatı" }, { status: 400 });
    }

    const { name, companyCode, taxNumber, taxOffice, tradeRegistryNo, mersisNo, city, address, phone, email, web, stampUrl, signatureUrl } = body;

    if (!name || name.trim() === "") {
      return NextResponse.json({ error: "Şirket adı boş olamaz." }, { status: 400 });
    }

    // Check if user is owner/admin of the company or a global ADMIN
    const companyUser = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId,
          companyId,
        },
      },
    });

    const isGlobalAdmin = session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN";
    const isCompanyOwner = companyUser?.role === "OWNER";
    const isCompanyAdmin = companyUser?.role === "ADMIN";
    const canManageCompany = companyUser?.canManageCompany;

    if (!isGlobalAdmin && !isCompanyOwner && !isCompanyAdmin && !canManageCompany) {
      console.log("Permission denied for user:", userId, "on company:", companyId, {
        userRole: session.user.role,
        companyUserRole: companyUser?.role
      });
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok. Sadece şirket sahibi veya adminleri güncelleme yapabilir." }, { status: 403 });
    }

    // Check if tax number is already used by another company
    let normalizedTaxNumber = null;
    if (taxNumber) {
      normalizedTaxNumber = taxNumber.toString().trim() || null;
      if (normalizedTaxNumber) {
        const existingCompany = await prisma.company.findFirst({
          where: {
            taxNumber: normalizedTaxNumber,
            NOT: { id: companyId },
          },
        });

        if (existingCompany) {
          return NextResponse.json({ error: "Bu vergi numarası ile kayıtlı başka bir şirket zaten var." }, { status: 400 });
        }
      }
    }

    // Check if company code is already used by another company
    let normalizedCompanyCode = null;
    if (companyCode) {
      normalizedCompanyCode = companyCode.toString().trim() || null;
      if (normalizedCompanyCode) {
        const existingCode = await prisma.company.findFirst({
          where: {
            companyCode: normalizedCompanyCode,
            NOT: { id: companyId },
          },
        });

        if (existingCode) {
          return NextResponse.json({ error: "Bu firma kodu zaten kullanımda" }, { status: 400 });
        }
      }
    }

    console.log("Starting prisma update for company:", companyId);
    try {
      const updatedCompany = await prisma.company.update({
        where: { id: companyId },
        data: {
          name: name.trim(),
          companyCode: normalizedCompanyCode,
          taxNumber: normalizedTaxNumber,
          taxOffice: taxOffice !== undefined ? (taxOffice?.trim() || null) : undefined,
          tradeRegistryNo: tradeRegistryNo !== undefined ? (tradeRegistryNo?.trim() || null) : undefined,
          mersisNo: mersisNo !== undefined ? (mersisNo?.trim() || null) : undefined,
          city: city !== undefined ? (city?.trim() || null) : undefined,
          address: address !== undefined ? (address?.trim() || null) : undefined,
          phone: phone !== undefined ? (phone?.trim() || null) : undefined,
          email: email !== undefined ? (email?.trim() || null) : undefined,
          web: web !== undefined ? (web?.trim() || null) : undefined,
          stampUrl: stampUrl !== undefined ? (stampUrl || null) : undefined,
          signatureUrl: signatureUrl !== undefined ? (signatureUrl || null) : undefined,
        },
      });

      console.log("Prisma update successful");
      return NextResponse.json(updatedCompany);
    } catch (updateError) {
      console.error("Prisma update failed:", updateError);
      return NextResponse.json({ 
        error: "Veritabanı güncelleme hatası", 
        details: updateError instanceof Error ? updateError.message : "Bilinmeyen veritabanı hatası" 
      }, { status: 500 });
    }
  } catch (error) {
    console.error("Company update error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ companyId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { companyId } = await params;

    // Check if user is owner of the company or a global ADMIN
    const companyUser = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId,
          companyId,
        },
      },
    });

    const isGlobalAdmin = session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN";
    const isCompanyOwner = companyUser?.role === "OWNER";

    if (!isGlobalAdmin && !isCompanyOwner) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok." }, { status: 403 });
    }

    // Don't allow deleting if it's the active company unless it's the only one
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { companies: true }
    });

    if (user?.activeCompanyId === companyId && user.companies.length > 1) {
      return NextResponse.json({ error: "Aktif şirketi silemezsiniz. Lütfen önce başka bir şirkete geçiş yapın." }, { status: 400 });
    }

    // Delete company - onDelete: Cascade in schema will handle relations
    await prisma.company.delete({
      where: { id: companyId }
    });

    // If it was the only company, clear activeCompanyId
    if (user?.companies.length === 1) {
      await prisma.user.update({
        where: { id: userId },
        data: { activeCompanyId: null }
      });
    }

    return NextResponse.json({ message: "Şirket başarıyla silindi." });
  } catch (error) {
    console.error("Company delete error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
