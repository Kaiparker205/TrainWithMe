import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/partners/[id]/messages — chat between me and my partner (id = partnership id)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;

    const partnership = await prisma.trainingPartner.findUnique({ where: { id } });
    if (!partnership) return new NextResponse("Not found", { status: 404 });
    if (partnership.user1Id !== session.user.id && partnership.user2Id !== session.user.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }
    if (partnership.status !== "ACCEPTED") return new NextResponse("Partnership not accepted", { status: 400 });

    const partnerId = partnership.user1Id === session.user.id ? partnership.user2Id : partnership.user1Id;

    const messages = await (prisma as any).coachMessage.findMany({
      where: {
        OR: [
          { senderId: session.user.id, receiverId: partnerId },
          { senderId: partnerId, receiverId: session.user.id },
        ],
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    });

    // Mark messages as read
    await (prisma as any).coachMessage.updateMany({
      where: { senderId: partnerId, receiverId: session.user.id, isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json(messages);
  } catch (error) {
    console.error("Partner messages GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/partners/[id]/messages — send message to partner
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const { content } = await req.json();
    if (!content?.trim()) return new NextResponse("content required", { status: 400 });

    const partnership = await prisma.trainingPartner.findUnique({ where: { id } });
    if (!partnership) return new NextResponse("Not found", { status: 404 });
    if (partnership.user1Id !== session.user.id && partnership.user2Id !== session.user.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }
    if (partnership.status !== "ACCEPTED") return new NextResponse("Partnership not accepted", { status: 400 });

    const partnerId = partnership.user1Id === session.user.id ? partnership.user2Id : partnership.user1Id;

    const message = await (prisma as any).coachMessage.create({
      data: { senderId: session.user.id, receiverId: partnerId, content },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error("Partner messages POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
