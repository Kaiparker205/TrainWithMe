import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/zones/[id]/messages — group chat history for a zone (members only)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id: zoneId } = await params;

    const membership = await prisma.zoneMember.findUnique({
      where: { userId_zoneId: { userId: session.user.id, zoneId } },
    });
    if (!membership) return new NextResponse("Join the zone to view its chat", { status: 403 });

    const messages = await prisma.zoneMessage.findMany({
      where: { zoneId },
      include: { sender: { include: { profile: true } } },
      orderBy: { createdAt: "asc" },
      take: 200,
    });

    return NextResponse.json(messages);
  } catch (error) {
    console.error("Zone messages GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/zones/[id]/messages — send a message to the zone chat (members only)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id: zoneId } = await params;
    const { content } = await req.json();
    if (!content?.trim()) return new NextResponse("content required", { status: 400 });

    const membership = await prisma.zoneMember.findUnique({
      where: { userId_zoneId: { userId: session.user.id, zoneId } },
    });
    if (!membership) return new NextResponse("Join the zone to chat", { status: 403 });

    const message = await prisma.zoneMessage.create({
      data: { zoneId, senderId: session.user.id, content },
      include: { sender: { include: { profile: true } } },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error("Zone messages POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
