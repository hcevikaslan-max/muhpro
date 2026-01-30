import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { status, response } = await req.json();

    const existingFeedback = await prisma.feedback.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            email: true,
            name: true,
          }
        }
      }
    });

    if (!existingFeedback) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    const feedback = await prisma.feedback.update({
      where: { id },
      data: {
        status,
        response,
      },
    });

    // Send email notification if response is added or status changed
    if (response && response !== existingFeedback.response && existingFeedback.user.email) {
      try {
        const statusText = {
          PENDING: "Beklemede",
          REVIEWING: "İnceleniyor",
          SOLVED: "Çözüldü",
          REJECTED: "Reddedildi"
        }[status as keyof typeof statusText] || status;

        await sendEmail({
          to: existingFeedback.user.email,
          subject: `Geri Bildiriminiz Hakkında: ${existingFeedback.title}`,
          companyId: existingFeedback.companyId || "system",
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; rounded: 10px;">
              <h2 style="color: #2563eb;">Geri Bildirim Yanıtı</h2>
              <p>Merhaba <strong>${existingFeedback.user.name || "Kullanıcı"}</strong>,</p>
              <p>Göndermiş olduğunuz geri bildirim hakkında bir güncelleme var:</p>
              
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; font-size: 14px; color: #64748b;">Geri Bildirim:</p>
                <p style="margin: 5px 0 0 0; font-weight: bold;">${existingFeedback.title}</p>
                <p style="margin: 10px 0 0 0; font-size: 14px;">${existingFeedback.description}</p>
              </div>

              <div style="background-color: #eff6ff; padding: 15px; border-left: 4px solid #2563eb; border-radius: 4px; margin: 20px 0;">
                <p style="margin: 0; font-size: 14px; color: #2563eb; font-weight: bold;">Destek Ekibi Yanıtı:</p>
                <p style="margin: 10px 0 0 0; white-space: pre-wrap;">${response}</p>
              </div>

              <p>Güncel Durum: <span style="font-weight: bold; color: #2563eb;">${statusText}</span></p>
              
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">
                MuhPro Muhasebe & Mutabakat & Takip Platformu
              </p>
            </div>
          `
        });
      } catch (emailError) {
        console.error("Failed to send feedback email:", emailError);
        // Don't fail the whole request if email fails
      }
    }

    return NextResponse.json(feedback);
  } catch (error) {
    console.error("Feedback update error:", error);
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

    // Only the owner or super admin can delete
    const existingFeedback = await prisma.feedback.findUnique({
      where: { id },
    });

    if (!existingFeedback) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    if (existingFeedback.userId !== session.user.id && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await prisma.feedback.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Feedback deletion error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
