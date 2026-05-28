import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId");

    if (!eventId) {
      return new NextResponse("Event ID required", { status: 400 });
    }

    const participation = await prisma.guildEventParticipant.findUnique({
      where: {
        eventId_userId: {
          eventId,
          userId: session.user.id,
        },
      },
    });

    return NextResponse.json(participation);
  } catch (error) {
    console.error("Event Participation GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
