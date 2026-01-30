import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // 1. Create Test Company
    const companyName = "Test Firması A.Ş.";
    const taxNumber = "1234567890";
    
    // Check if it already exists
    let company = await prisma.company.findUnique({
      where: { taxNumber }
    });

    if (!company) {
      company = await prisma.company.create({
        data: {
          name: companyName,
          taxNumber,
          taxOffice: "Test Vergi Dairesi",
          city: "İstanbul",
          address: "Test Mahallesi, Deneme Sokak No:1, Kadıköy/İstanbul",
          companyCode: "TEST001",
          users: {
            create: {
              userId: userId,
              role: "OWNER",
              canAdd: true,
              canEdit: true,
              canDelete: true,
            }
          }
        }
      });
    } else {
      // Ensure user is linked to it
      const relation = await prisma.companyUser.findUnique({
        where: {
          userId_companyId: {
            userId,
            companyId: company.id
          }
        }
      });

      if (!relation) {
        await prisma.companyUser.create({
          data: {
            userId,
            companyId: company.id,
            role: "OWNER",
            canAdd: true,
            canEdit: true,
            canDelete: true,
          }
        });
      }
    }

    // Set as active company for the user
    await prisma.user.update({
      where: { id: userId },
      data: { activeCompanyId: company.id }
    });

    // 2. Create Test Branches
    const branches = [
      { name: "Merkez Şube", code: "001", address: "Kadıköy, İstanbul", city: "İstanbul" },
      { name: "Ankara Şubesi", code: "006", address: "Çankaya, Ankara", city: "Ankara" },
    ];

    const branchList = [];
    for (const b of branches) {
      const branch = await prisma.branch.upsert({
        where: {
          companyId_code: {
            companyId: company.id,
            code: b.code
          }
        },
        update: {},
        create: {
          ...b,
          companyId: company.id
        }
      });
      branchList.push(branch);
    }

    // 3. Create Test Personnel
    const testPersonnel = [
      { 
        name: "Ahmet Yılmaz", 
        tcNo: "11111111110", 
        phone: "5551112233", 
        email: "ahmet@test.com",
        address: "Test Adres 1",
        position: "Yazılım Geliştirici",
        branchCode: "001",
        branchName: "Merkez Şube",
        status: "ACTIVE"
      },
      { 
        name: "Ayşe Demir", 
        tcNo: "22222222220", 
        phone: "5552223344", 
        email: "ayse@test.com",
        address: "Test Adres 2",
        position: "İnsan Kaynakları",
        branchCode: "001",
        branchName: "Merkez Şube",
        status: "ACTIVE"
      }
    ];

    const personnelList = [];
    for (const p of testPersonnel) {
      const personnel = await prisma.personnel.upsert({
        where: {
          tcNo_companyId: {
            tcNo: p.tcNo,
            companyId: company.id
          }
        },
        update: {},
        create: {
          ...p,
          companyId: company.id,
          startDate: new Date("2023-01-01"),
        }
      });
      personnelList.push(personnel);
    }


    // 5. Create Test Salary Attachment
    if (personnelList.length > 0) {
      await prisma.salaryAttachment.create({
        data: {
          personnelId: personnelList[0].id,
          executionFileNo: "2024/1234 Esas",
          executionOffice: "İstanbul 1. İcra Dairesi",
          creditorName: "Örnek Banka A.Ş.",
          totalAmount: 50000,
          monthlyAmount: 2500,
          remainingAmount: 45000,
          status: "ACTIVE",
          companyId: company.id
        }
      });
    }

    // 6. Create Test Leaves
    if (personnelList.length > 0) {
      await prisma.annualLeave.create({
        data: {
          personnelId: personnelList[0].id,
          startDate: new Date("2024-06-01"),
          endDate: new Date("2024-06-05"),
          days: 4,
          type: "Yıllık İzin",
          status: "Approved",
          companyId: company.id
        }
      });
    }

    // 7. Create Test Vehicles
    const vehicle = await prisma.vehicle.create({
      data: {
        plate: "34 TEST 123",
        brand: "Volkswagen",
        model: "Passat",
        year: 2022,
        companyId: company.id,
        status: "Aktif"
      }
    });

    await prisma.fuelRecord.create({
      data: {
        vehicleId: vehicle.id,
        date: new Date(),
        mileage: 15000,
        liters: 45,
        costPerLiter: 42.5,
        totalCost: 1912.5
      }
    });

    // 8. Create Test Contact
    await prisma.contact.create({
      data: {
        name: "Örnek Müşteri Ltd. Şti.",
        taxNumber: "9876543210",
        taxOffice: "Marmara Kurumlar",
        city: "İstanbul",
        type: "Müşteri",
        companyId: company.id
      }
    });

    // 9. Create Test Document Template
    await prisma.documentTemplate.create({
      data: {
        name: "Özel Firma Sözleşmesi",
        type: "CUSTOM",
        content: "<p>Bu bir test sözleşme içeriğidir.</p>",
        companyId: company.id
      }
    });

    // 10. Create Test Maintenance
    await prisma.maintenance.create({
      data: {
        vehicleId: vehicle.id,
        date: new Date(),
        mileage: 12000,
        description: "Periyodik Bakım",
        cost: 4500,
        nextMaintenanceDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
        nextMaintenanceMileage: 27000
      }
    });

    // 11. Create Test Reconciliations
    // Create another company for reconciliation
    const otherCompanyName = "Örnek Tedarikçi A.Ş.";
    const otherTaxNumber = "9998887776";
    
    let otherCompany = await prisma.company.findUnique({
      where: { taxNumber: otherTaxNumber }
    });

    if (!otherCompany) {
      otherCompany = await prisma.company.create({
        data: {
          name: otherCompanyName,
          taxNumber: otherTaxNumber,
          taxOffice: "Mecidiyeköy VD",
          city: "İstanbul"
        }
      });
    }

    // Sent Reconciliation
    await prisma.reconciliation.create({
      data: {
        type: "BA",
        status: "PENDING",
        period: "2024-01",
        amount: 15450.75,
        currency: "TRY",
        senderId: company.id,
        receiverId: otherCompany.id,
        notes: "Ocak ayı mutabakatı"
      }
    });

    // Received Reconciliation
    await prisma.reconciliation.create({
      data: {
        type: "BS",
        status: "APPROVED",
        period: "2023-12",
        amount: 8200.00,
        currency: "TRY",
        senderId: otherCompany.id,
        receiverId: company.id,
        notes: "Aralık ayı mutabakatı",
        approvedAt: new Date()
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: "Test firması ve kapsamlı test verileri başarıyla oluşturuldu.",
      companyId: company.id
    });
  } catch (error) {
    console.error("CREATE TEST COMPANY ERROR:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
