import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
// Force reload: 2026-01-29 16:50
import { FeedbackType, FeedbackStatus } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, description, type } = await req.json();

    if (!title || !description) {
      return NextResponse.json({ error: "Başlık ve açıklama zorunludur" }, { status: 400 });
    }

    console.log("Creating feedback with data:", {
      userId: session.user.id,
      companyId: session.user.activeCompanyId,
      title,
      description,
      type
    });
    
    if (!prisma) {
      console.error("Prisma client is undefined!");
      return NextResponse.json({ error: "Veritabanı bağlantı hatası" }, { status: 500 });
    }

    if (!prisma.feedback) {
      const models = Object.keys(prisma).filter(k => !k.startsWith('_') && !k.startsWith('$'));
      console.error("Prisma feedback model is missing! Available models:", models);
      return NextResponse.json({ 
        error: "Geri bildirim modeli veritabanı istemcisinde bulunamadı.",
        availableModels: models 
      }, { status: 500 });
    }

    const feedback = await prisma.feedback.create({
      data: {
        userId: session.user.id,
        companyId: session.user.activeCompanyId || null,
        title,
        description,
        type: (type as FeedbackType) || FeedbackType.REQUEST,
        status: FeedbackStatus.PENDING,
      },
    });

    return NextResponse.json(feedback);
  } catch (error: any) {
    console.error("Feedback creation error:", error);
    return NextResponse.json({ 
      error: "Geri bildirim oluşturulurken bir hata oluştu", 
      details: error.message 
    }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // If super admin, show all feedback. If customer, show only their feedback.
    if (session.user.role === "SUPER_ADMIN") {
      const feedbacks = await prisma.feedback.findMany({
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
          company: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
      return NextResponse.json(feedbacks);
    } else {
      const feedbacks = await prisma.feedback.findMany({
        where: {
          userId: session.user.id,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
      return NextResponse.json(feedbacks);
    }
  } catch (error) {
    console.error("Feedback fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
