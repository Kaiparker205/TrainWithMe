import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { eventId } = body;

    await prisma.guildEventParticipant.delete({
      where: {
        eventId_userId: {
          eventId,
          userId: session.user.id,
        },
      },
    });

    return new NextResponse("Left Event", { status: 200 });
  } catch (error) {
    console.error("Event Leave error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
