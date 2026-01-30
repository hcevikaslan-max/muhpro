import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { sendWhatsApp } from "@/lib/whatsapp";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    const reconciliation = await prisma.reconciliation.findUnique({
      where: { token },
      include: {
        sender: {
          include: {
            integrationSettings: true
          }
        },
        receiver: true,
      },
    });

    if (!reconciliation) {
      return NextResponse.json({ error: "Mutabakat bulunamadı veya geçersiz link." }, { status: 404 });
    }

    // Mark as viewed if not already
    if (!reconciliation.portalViewedAt) {
      await prisma.reconciliation.update({
        where: { id: reconciliation.id },
        data: { 
          portalViewedAt: new Date(),
          // If viewed via portal, we can assume email or whatsapp was opened
          ...( !reconciliation.emailViewedAt && { emailViewedAt: new Date() } ),
          ...( !reconciliation.whatsappViewedAt && { whatsappViewedAt: new Date() } )
        },
      });
    }

    // Determine template type
    let templateType = reconciliation.type.toString();
    if (Number(reconciliation.amount) === 0) {
        templateType = "BAKIYESIZ";
    }

    // Fetch template
    // Priority: Company Specific -> System Default
    let template = await prisma.documentTemplate.findFirst({
        where: {
            type: "RECONCILIATION_LETTER",
            name: templateType,
            companyId: reconciliation.senderId
        }
    });

    if (!template) {
        template = await prisma.documentTemplate.findFirst({
            where: {
                type: "RECONCILIATION_LETTER",
                name: templateType,
                companyId: null
            }
        });
    }

    let templateContent = null;
    if (template) {
        try {
            templateContent = JSON.parse(template.content);
        } catch(e) {
            templateContent = { shortName: templateType, intro: template.content, notes: [] };
        }
    }

    // Return limited data for security
    return NextResponse.json({
      id: reconciliation.id,
      type: reconciliation.type,
      template: templateContent,
      period: reconciliation.period,
      amount: Number(reconciliation.amount),
      currency: reconciliation.currency,
      status: reconciliation.status,
      notes: reconciliation.notes,
      allowCustomerUploads: reconciliation.sender.integrationSettings?.allowCustomerUploads ?? true,
      sender: {
        name: reconciliation.sender.name,
        taxNumber: reconciliation.sender.taxNumber,
        taxOffice: reconciliation.sender.taxOffice,
        tradeRegistryNo: reconciliation.sender.tradeRegistryNo,
        mersisNo: reconciliation.sender.mersisNo,
        address: reconciliation.sender.address,
        phone: reconciliation.sender.phone,
        email: reconciliation.sender.email,
        web: reconciliation.sender.web,
        stampUrl: reconciliation.sender.stampUrl,
        signatureUrl: reconciliation.sender.signatureUrl
      },
      receiver: {
        name: reconciliation.receiver.name,
        taxNumber: reconciliation.receiver.taxNumber,
        taxOffice: reconciliation.receiver.taxOffice,
      },
      createdAt: reconciliation.createdAt,
      respondedAt: reconciliation.respondedAt,
      responseNote: reconciliation.responseNote,
      resultReason: reconciliation.resultReason,
      attachments: reconciliation.attachments,
    });

  } catch (error) {
    console.error("Portal fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const body = await req.json();
    const { action, note, resultReason, attachments } = body;

    if (!["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json({ error: "Geçersiz işlem" }, { status: 400 });
    }

    const reconciliation = await prisma.reconciliation.findUnique({
      where: { token },
      include: {
        sender: {
          include: {
            integrationSettings: true,
            users: {
              where: {
                role: { in: ["OWNER", "ADMIN"] }
              },
              include: {
                user: true
              }
            }
          }
        },
        receiver: true,
      }
    });

    if (!reconciliation) {
      return NextResponse.json({ error: "Mutabakat bulunamadı" }, { status: 404 });
    }

    if (reconciliation.status !== "PENDING") {
      return NextResponse.json({ error: "Bu mutabakat zaten yanıtlanmış." }, { status: 400 });
    }

    await prisma.reconciliation.update({
      where: { id: reconciliation.id },
      data: {
        status: action === "APPROVE" ? "APPROVED" : "REJECTED",
        responseNote: note,
        resultReason: resultReason,
        respondedAt: new Date(),
        attachments: attachments || [],
      },
    });

    // Notify company users if enabled
    const settings = reconciliation.sender.integrationSettings;
    if (settings?.notifyOnNewData) {
      const usersToNotify = reconciliation.sender.users;
      
      for (const cu of usersToNotify) {
        const user = cu.user;
        if (!user.email) continue;

        // Send Email notification
        await sendEmail({
          to: user.email,
          subject: `Yeni Mutabakat Yanıtı: ${reconciliation.receiver.name}`,
          html: `
            <h3>Yeni Mutabakat Yanıtı</h3>
            <p><strong>Firma:</strong> ${reconciliation.receiver.name}</p>
            <p><strong>Dönem:</strong> ${reconciliation.period}</p>
            <p><strong>Durum:</strong> ${action === "APPROVE" ? "Mutabık" : "Mutabık Değil"}</p>
            <p><strong>Not:</strong> ${note || "Belirtilmedi"}</p>
            <p><strong>Neden:</strong> ${resultReason || "Belirtilmedi"}</p>
            ${attachments && attachments.length > 0 ? `<p><strong>Ekler:</strong> ${attachments.length} dosya yüklendi.</p>` : ""}
            <p><a href="${process.env.NEXTAUTH_URL}/reconciliations">Mutabakatları Görüntüle</a></p>
          `,
          companyId: reconciliation.senderId
        });

        // Send WhatsApp if enabled
        if (settings.whatsappNotifications && user.phone) {
            const message = `Sayın ${user.name}, ${reconciliation.receiver.name} firması ${reconciliation.period} dönemi mutabakatını yanıtladı. Durum: ${action === "APPROVE" ? "Mutabık" : "Mutabık Değil"}.`;
            await sendWhatsApp({
                to: user.phone,
                message,
                companyId: reconciliation.senderId
            });
        }
      }
    }

    // Log the incoming communication
    await prisma.communicationLog.create({
      data: {
        companyId: reconciliation.senderId,
        type: "EMAIL", // It was responded via the email link
        sender: reconciliation.receiverEmail || "Counterparty",
        receiver: "System",
        subject: `Response to ${reconciliation.type} Reconciliation (${reconciliation.period})`,
        content: `Status: ${action}\nNote: ${note || "No note"}\nReason: ${resultReason || "No reason"}`,
        status: "DELIVERED",
        metadata: {
          token,
          reconciliationId: reconciliation.id,
          action
        }
      }
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Portal response error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


