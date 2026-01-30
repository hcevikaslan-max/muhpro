import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

// Helper to parse numeric values from strings or numbers (handles Turkish/European formats)
const parseAmount = (val: any) => {
  if (val === undefined || val === null || val === "") return null;
  let strVal = val.toString().trim();
  // Remove currency symbols and extra spaces
  strVal = strVal.replace(/[^\d,.-]/g, "");
  
  if (strVal === "") return null;

  // Handle European/Turkish format (1.234,56) vs US format (1,234.56)
  if (strVal.includes(".") && strVal.includes(",")) {
    // If both exist, assume dot is thousands separator and comma is decimal
    strVal = strVal.replace(/\./g, "").replace(",", ".");
  } else if (strVal.includes(",")) {
    // If only comma exists, check if it looks like a decimal separator
    const parts = strVal.split(",");
    if (parts[parts.length - 1].length <= 2) {
      strVal = strVal.replace(",", ".");
    } else {
      // Probably thousands separator (e.g. 1,000)
      strVal = strVal.replace(",", "");
    }
  }
  const parsed = parseFloat(strVal);
  return isNaN(parsed) ? null : parsed;
};

// Helper to parse date strings
const parseDateValue = (val: any) => {
  if (!val || val === "") return null;
  
  // Handle Excel numeric dates
  if (typeof val === "number") {
    try {
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      return isNaN(date.getTime()) ? null : date;
    } catch (e) {
      return null;
    }
  }

  let dateStr = val.toString().trim();
  
  // Try parsing common formats
  const dotMatch = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (dotMatch) {
    const [_, d, m, y] = dotMatch;
    const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    return isNaN(date.getTime()) ? null : date;
  }

  const slashMatch = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [_, d, m, y] = slashMatch;
    const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    return isNaN(date.getTime()) ? null : date;
  }

  const isoMatch = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [_, y, m, d] = isoMatch;
    const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    return isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
};

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    console.log("POST /api/vehicles: Received body type:", Array.isArray(body) ? "Array" : "Object");

    const sessionCompanyId = session.user.activeCompanyId;

    // Handle Bulk Import
    if (Array.isArray(body)) {
      console.log(`POST /api/vehicles: Bulk import of ${body.length} vehicles`);
      
      const vehiclesToCreate = body.map(v => ({
        plate: v.plate?.toString().toUpperCase().trim(),
        brand: v.brand || "-",
        model: v.model || "-",
        year: parseInt(v.year?.toString() || new Date().getFullYear().toString()),
        ruhsatNo: v.ruhsatNo?.toString() || null,
        inspectionDate: parseDateValue(v.inspectionDate),
        trafficInsuranceDate: parseDateValue(v.trafficInsuranceDate),
        trafficInsuranceAmount: parseAmount(v.trafficInsuranceAmount),
        insuranceDate: parseDateValue(v.insuranceDate),
        insuranceAmount: parseAmount(v.insuranceAmount),
        status: v.status || "Aktif",
        companyId: v.companyId || sessionCompanyId,
        companyCode: v.companyCode?.toString() || null,
        branchCode: v.branchCode?.toString() || null,
      })).filter(v => v.plate && v.companyId);

      if (vehiclesToCreate.length === 0) {
        return NextResponse.json({ error: "Geçerli araç verisi bulunamadı." }, { status: 400 });
      }

      const result = await prisma.vehicle.createMany({
        data: vehiclesToCreate,
        skipDuplicates: true,
      });

      await createLog({
        userId: session.user.id,
        companyId: sessionCompanyId || "multiple",
        module: "VEHICLE",
        action: "CREATE",
        description: `${result.count} adet araç toplu olarak eklendi.`,
        userAgent: req.headers.get("user-agent") || undefined,
      });

      return NextResponse.json({ success: true, count: result.count });
    }

    // Handle Single Creation
    const { 
      plate, brand, model, year, ruhsatNo,
      inspectionDate, trafficInsuranceDate, trafficInsuranceAmount,
      insuranceDate, insuranceAmount, status,
      companyId: bodyCompanyId,
      companyCode,
      branchCode
    } = body;

    const companyId = bodyCompanyId || sessionCompanyId;
    
    if (!companyId) {
      return NextResponse.json({ error: "Lütfen bir şirket seçin." }, { status: 400 });
    }

    if (!plate || !brand || !model) {
      return NextResponse.json({ error: "Plaka, marka ve model alanları zorunludur." }, { status: 400 });
    }

    const existingVehicle = await prisma.vehicle.findFirst({
      where: { 
        plate: {
          equals: String(plate),
          mode: 'insensitive'
        }
      },
    });

    if (existingVehicle) {
      return NextResponse.json({ error: `Bu plaka (${plate}) ile zaten bir araç kayıtlı.` }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        plate,
        brand,
        model,
        year: parseInt(year?.toString() || new Date().getFullYear().toString()),
        ruhsatNo: ruhsatNo || null,
        inspectionDate: inspectionDate && inspectionDate !== "" ? new Date(inspectionDate) : null,
        trafficInsuranceDate: trafficInsuranceDate && trafficInsuranceDate !== "" ? new Date(trafficInsuranceDate) : null,
        trafficInsuranceAmount: parseAmount(trafficInsuranceAmount),
        insuranceDate: insuranceDate && insuranceDate !== "" ? new Date(insuranceDate) : null,
        insuranceAmount: parseAmount(insuranceAmount),
        status: status || "Aktif",
        companyId,
        companyCode: companyCode || null,
        branchCode: branchCode || null,
      },
    });

    await createLog({
      userId: session.user.id,
      companyId,
      module: "VEHICLE",
      action: "CREATE",
      recordId: vehicle.id,
      newValue: vehicle,
      description: `${vehicle.plate} plakalı araç eklendi.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({
      ...vehicle,
      trafficInsuranceAmount: vehicle.trafficInsuranceAmount ? Number(vehicle.trafficInsuranceAmount) : null,
      insuranceAmount: vehicle.insuranceAmount ? Number(vehicle.insuranceAmount) : null,
    });
  } catch (error) {
    console.error("Vehicle creation error:", error);
    return NextResponse.json({ 
      error: "Sunucu hatası", 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(req.url);
    const showAll = searchParams.get("all") === "true";
    const filterCompanyId = searchParams.get("companyId");

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const activeCompanyId = session.user.activeCompanyId;
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";

    const where: any = {};
    
    if (isSuperAdmin) {
      if (filterCompanyId) {
        where.companyId = filterCompanyId;
      } else if (!showAll && activeCompanyId) {
        where.companyId = activeCompanyId;
      }
    } else {
      if (filterCompanyId) {
        const userCompany = await prisma.companyUser.findUnique({
          where: { userId_companyId: { userId: session.user.id, companyId: filterCompanyId } }
        });
        if (userCompany) where.companyId = filterCompanyId;
        else return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      } else if (showAll || !activeCompanyId) {
        const userCompanies = await prisma.companyUser.findMany({
          where: { userId: session.user.id },
          select: { companyId: true }
        });
        const companyIds = userCompanies.map(uc => uc.companyId);
        if (companyIds.length === 0) return NextResponse.json([]);
        where.companyId = { in: companyIds };
      } else {
        where.companyId = activeCompanyId;
      }
    }

    const vehicles = await prisma.vehicle.findMany({
      where,
      select: {
        id: true,
        plate: true,
        brand: true,
        model: true,
        year: true,
        ruhsatNo: true,
        inspectionDate: true,
        trafficInsuranceDate: true,
        trafficInsuranceAmount: true,
        insuranceDate: true,
        insuranceAmount: true,
        status: true,
        companyId: true,
        companyCode: true,
        branchCode: true,
        createdAt: true,
        updatedAt: true,
        company: { select: { name: true } }
      },
      orderBy: { plate: "asc" },
    });

    const serializedVehicles = vehicles.map(vehicle => ({
      ...vehicle,
      trafficInsuranceAmount: vehicle.trafficInsuranceAmount ? Number(vehicle.trafficInsuranceAmount) : null,
      insuranceAmount: vehicle.insuranceAmount ? Number(vehicle.insuranceAmount) : null,
    }));

    return NextResponse.json(serializedVehicles);
  } catch (error) {
    console.error("GET /api/vehicles error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
