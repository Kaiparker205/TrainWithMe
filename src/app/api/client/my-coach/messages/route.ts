import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/client/my-coach/messages?coachId=<id>
export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const coachId = searchParams.get("coachId");
    if (!coachId) return new NextResponse("coachId required", { status: 400 });

    const clientId = session.user.id;

    const messages = await (prisma as any).coachMessage.findMany({
      where: {
        OR: [
          { senderId: clientId, receiverId: coachId },
          { senderId: coachId, receiverId: clientId },
        ],
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    });

    // Mark unread messages as read
    await (prisma as any).coachMessage.updateMany({
      where: { senderId: coachId, receiverId: clientId, isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json(messages);
  } catch (error) {
    console.error("client messages GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/client/my-coach/messages
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { coachId, content } = await req.json();
    if (!coachId || !content) return new NextResponse("coachId and content required", { status: 400 });

    const message = await (prisma as any).coachMessage.create({
      data: {
        senderId: session.user.id,
        receiverId: coachId,
        content,
      },
    });

    return NextResponse.json(message);
  } catch (error) {
    console.error("client messages POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
