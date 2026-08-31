import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { addGuildXP } from "@/lib/challenges";

const EVENT_XP_REWARD = 500;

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

// Leader confirms a participant attended the event → awards the fixed XP reward
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const { userId } = await req.json();
    if (!userId) {
      return new NextResponse("userId is required", { status: 400 });
    }

    const event = await prisma.guildEvent.findUnique({ where: { id } });
    if (!event) return new NextResponse("Event not found", { status: 404 });

    const membership = await prisma.guildMember.findUnique({
      where: { guildId_userId: { guildId: event.guildId, userId: session.user.id } },
    });
    if (!membership || membership.role.toUpperCase() !== "LEADER") {
      return new NextResponse("Only the guild leader can confirm participants", { status: 403 });
    }

    const participant = await prisma.guildEventParticipant.findUnique({
      where: { eventId_userId: { eventId: id, userId } },
    });
    if (!participant) return new NextResponse("Participant not found", { status: 404 });
    if (participant.confirmed) return NextResponse.json(participant);

    const updated = await prisma.$transaction(async (tx) => {
      const confirmedParticipant = await tx.guildEventParticipant.update({
        where: { id: participant.id },
        data: { confirmed: true, confirmedAt: new Date() },
      });

      await tx.xPTransaction.create({
        data: {
          userId,
          amount: EVENT_XP_REWARD,
          reason: `Guild event: ${event.title}`,
        },
      });
      await addGuildXP(tx, userId, EVENT_XP_REWARD);

      const profile = await tx.profile.findUnique({ where: { userId } });
      if (!profile) throw new Error("Profile not found");

      const newXP = profile.xp + EVENT_XP_REWARD;
      const newLevel = Math.floor(newXP / 100) + 1;

      let newRankId = profile.rankId;
      const rank = await tx.rank.findFirst({
        where: { minLevel: { lte: newLevel } },
        orderBy: { minLevel: "desc" },
      });
      if (rank) newRankId = rank.id;

      await tx.profile.update({
        where: { userId },
        data: { xp: newXP, level: newLevel, rankId: newRankId },
      });

      return confirmedParticipant;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Event Participant confirm error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
