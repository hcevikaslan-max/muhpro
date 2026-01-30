import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.activeCompanyId;
    
    const where: any = {};
    
    if (companyId) {
      where.companyId = companyId;
    } else {
      // Fetch all companies user belongs to
      const userCompanies = await prisma.companyUser.findMany({
        where: { userId: session.user.id },
        select: { companyId: true }
      });
      const companyIds = userCompanies.map(uc => uc.companyId);
      
      if (companyIds.length === 0) {
        return NextResponse.json([]);
      }
      
      where.companyId = { in: companyIds };
    }

    const stocks = await prisma.stock.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    // Convert Decimals to Numbers for JSON serialization
    const serializedStocks = stocks.map(s => ({
      ...s,
      minAmount: s.minAmount ? Number(s.minAmount) : null,
      maxAmount: s.maxAmount ? Number(s.maxAmount) : null,
      retailPurchaseKdv: s.retailPurchaseKdv ? Number(s.retailPurchaseKdv) : null,
      retailSalesKdv: s.retailSalesKdv ? Number(s.retailSalesKdv) : null,
      wholesalePurchaseKdv: s.wholesalePurchaseKdv ? Number(s.wholesalePurchaseKdv) : null,
      wholesaleSalesKdv: s.wholesaleSalesKdv ? Number(s.wholesaleSalesKdv) : null,
      purchaseTevkifatRate: s.purchaseTevkifatRate ? Number(s.purchaseTevkifatRate) : null,
      salesTevkifatRate: s.salesTevkifatRate ? Number(s.salesTevkifatRate) : null,
      purchaseDiscount1: s.purchaseDiscount1 ? Number(s.purchaseDiscount1) : null,
      salesDiscount1: s.salesDiscount1 ? Number(s.salesDiscount1) : null,
      otvAmount: s.otvAmount ? Number(s.otvAmount) : null,
    }));

    return NextResponse.json(serializedStocks);
  } catch (error) {
    console.error("Stocks fetch error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
