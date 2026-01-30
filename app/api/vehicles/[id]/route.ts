import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const companyId = session.user.activeCompanyId;

    if (!companyId) {
      return NextResponse.json({ error: "Aktif şirket seçilmemiş" }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: {
        id: id,
      },
    });

    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    if (vehicle.companyId !== companyId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const serializedVehicle = {
      ...vehicle,
      trafficInsuranceAmount: vehicle.trafficInsuranceAmount ? Number(vehicle.trafficInsuranceAmount) : null,
      insuranceAmount: vehicle.insuranceAmount ? Number(vehicle.insuranceAmount) : null,
    };

    return NextResponse.json(serializedVehicle);
  } catch (error) {
    console.error("Vehicle fetch error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const companyId = session.user.activeCompanyId;

    if (!companyId) {
      return NextResponse.json({ error: "Aktif şirket seçilmemiş" }, { status: 400 });
    }

    const existingVehicle = await prisma.vehicle.findUnique({
      where: { id: id },
    });

    if (!existingVehicle) {
      return NextResponse.json({ error: "Araç bulunamadı" }, { status: 404 });
    }

    if (existingVehicle.companyId !== companyId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const body = await req.json();
    const { 
      plate, 
      brand, 
      model, 
      year, 
      ruhsatNo,
      inspectionDate,
      trafficInsuranceDate,
      trafficInsuranceAmount,
      insuranceDate,
      insuranceAmount,
      status,
      companyId: bodyCompanyId,
      companyCode,
      branchCode
    } = body;

    const targetCompanyId = bodyCompanyId || existingVehicle.companyId;

    const parseNumericValue = (val: string | number | null | undefined) => {
      if (val === undefined || val === null || val === "") return null;
      const parsed = parseFloat(val.toString());
      return isNaN(parsed) ? null : parsed;
    };

    const vehicle = await prisma.vehicle.update({
      where: { id: id },
      data: {
        plate,
        brand,
        model,
        year: parseInt(year.toString()),
        ruhsatNo: ruhsatNo || null,
        inspectionDate: inspectionDate && inspectionDate !== "" ? new Date(inspectionDate) : null,
        trafficInsuranceDate: trafficInsuranceDate && trafficInsuranceDate !== "" ? new Date(trafficInsuranceDate) : null,
        trafficInsuranceAmount: parseAmount(trafficInsuranceAmount),
        insuranceDate: insuranceDate && insuranceDate !== "" ? new Date(insuranceDate) : null,
        insuranceAmount: parseAmount(insuranceAmount),
        status: status || "Aktif",
        companyId: targetCompanyId,
        companyCode: companyCode || null,
        branchCode: branchCode || null,
      },
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId: existingVehicle.companyId,
      module: "VEHICLE",
      action: "UPDATE",
      recordId: vehicle.id,
      oldValue: existingVehicle,
      newValue: vehicle,
      description: `${vehicle.plate} plakalı araç bilgileri güncellendi.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    const serializedVehicle = {
      ...vehicle,
      trafficInsuranceAmount: vehicle.trafficInsuranceAmount ? Number(vehicle.trafficInsuranceAmount) : null,
      insuranceAmount: vehicle.insuranceAmount ? Number(vehicle.insuranceAmount) : null,
    };

    return NextResponse.json(serializedVehicle);
  } catch (error) {
    console.error("Vehicle update error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const companyId = session.user.activeCompanyId;

    if (!companyId) {
      return NextResponse.json({ error: "Aktif şirket seçilmemiş" }, { status: 400 });
    }

    const existingVehicle = await prisma.vehicle.findUnique({
      where: { id: id },
    });

    if (!existingVehicle) {
      return NextResponse.json({ error: "Araç bulunamadı" }, { status: 404 });
    }

    if (existingVehicle.companyId !== companyId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    await prisma.vehicle.delete({
      where: { id: id },
    });

    // Audit Log
    await createLog({
      userId: session.user.id,
      companyId: existingVehicle.companyId,
      module: "VEHICLE",
      action: "DELETE",
      recordId: id,
      oldValue: existingVehicle,
      description: `${existingVehicle.plate} plakalı araç silindi.`,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({ message: "Araç başarıyla silindi" });
  } catch (error) {
    console.error("Vehicle deletion error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
