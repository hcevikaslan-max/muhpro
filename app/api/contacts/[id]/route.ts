import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createLog } from "@/lib/logger";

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
    const body = await req.json();
    const companyId = session.user.activeCompanyId;

    if (!companyId) {
      return NextResponse.json({ error: "Aktif şirket seçilmemiş" }, { status: 400 });
    }

    const existingContact = await prisma.contact.findFirst({
      where: {
        id,
        companyId,
      },
    });

    if (!existingContact) {
      return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });
    }

    // Helper to format phone number
    const formatPhone = (phone: any): string | null => {
      if (!phone) return null;
      let cleaned = String(phone).replace(/\D/g, ""); // Only digits
      if (cleaned === "") return null;
      
      // If it's 10 digits and starts with 5, prepend 0
      if (cleaned.length === 10 && cleaned.startsWith("5")) {
        cleaned = "0" + cleaned;
      }
      
      return cleaned;
    };

    const contact = await prisma.contact.update({
      where: { id },
      data: {
        name: body.name,
        email: body.email || null,
        phone: formatPhone(body.phone),
        taxNumber: body.taxNumber || null,
        taxOffice: body.taxOffice || null,
        city: body.city || null,
        district: body.district || null,
        address: body.address || null,
        type: body.type || "Müşteri",
        contactPerson: body.contactPerson || null,
        paymentTerm: body.paymentTerm ? parseInt(body.paymentTerm.toString()) : null,
        riskLimit: body.riskLimit ? parseFloat(body.riskLimit.toString()) : null,
        defaultKdv: body.defaultKdv ? parseInt(body.defaultKdv.toString()) : null,
        notes: body.notes || null,
        cIskonto1: body.cIskonto1 ? parseFloat(body.cIskonto1.toString()) : 0,
        cIskonto2: body.cIskonto2 ? parseFloat(body.cIskonto2.toString()) : 0,
        cIskonto3: body.cIskonto3 ? parseFloat(body.cIskonto3.toString()) : 0,
        cIskonto4: body.cIskonto4 ? parseFloat(body.cIskonto4.toString()) : 0,
        cIskonto5: body.cIskonto5 ? parseFloat(body.cIskonto5.toString()) : 0,
      },
    });

    await createLog({
      userId: session.user.id,
      companyId,
      module: "CONTACT",
      action: "UPDATE",
      recordId: contact.id,
      oldValue: existingContact,
      newValue: contact,
      description: `${contact.name} güncellendi.`,
    });

    return NextResponse.json(contact);
  } catch (error) {
    console.error("Contact update error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}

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

    const contact = await prisma.contact.findFirst({
      where: {
        id,
        companyId,
      },
      include: {
        transactions: {
          orderBy: {
            date: 'asc'
          }
        },
        invoices: {
          orderBy: {
            invoiceDate: 'asc'
          }
        }
      }
    });

    if (!contact) {
      return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });
    }

    return NextResponse.json(contact);
  } catch (error) {
    console.error("Contact fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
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

    const existingContact = await prisma.contact.findFirst({
      where: {
        id,
        companyId,
      },
    });

    if (!existingContact) {
      return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });
    }

    await prisma.contact.delete({
      where: { id },
    });

    await createLog({
      userId: session.user.id,
      companyId,
      module: "CONTACT",
      action: "DELETE",
      recordId: id,
      oldValue: existingContact,
      description: `${existingContact.name} rehberden silindi.`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact delete error:", error);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: error instanceof Error ? error.message : "Bilinmeyen hata" 
    }, { status: 500 });
  }
}
