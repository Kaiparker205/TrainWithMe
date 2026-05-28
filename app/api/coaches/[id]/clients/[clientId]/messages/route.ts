import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string, clientId: string }> }
) {
  try {
    const { id, clientId } = await params;

    const messages = await (prisma as any).coachMessage.findMany({
      where: {
        OR: [
          { senderId: id, receiverId: clientId },
          { senderId: clientId, receiverId: id }
        ]
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(messages.reverse());
  } catch (error) {
    console.error("Messages GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; clientId: string }> }
) {
  try {
    const { id, clientId } = await params;
    const { content } = await req.json();

    if (!content) {
      return new NextResponse("Content is required", { status: 400 });
    }

    const message = await (prisma as any).coachMessage.create({
      data: {
        senderId: id,
        receiverId: clientId,
        content: content,
      }
    });

    return NextResponse.json(message);
  } catch (error) {
    console.error("Messages POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
