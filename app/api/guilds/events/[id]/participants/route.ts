import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const participants = await prisma.guildEventParticipant.findMany({
      where: { eventId: id },
      include: {
        user: {
          include: { profile: true }
        }
      },
      orderBy: { registeredAt: "asc" },
    });

    return NextResponse.json(participants);
  } catch (error) {
    console.error("Event Participants GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
