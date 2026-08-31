import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const PARTICIPATION_XP = 200;

// Once the zone has ended, award XP to every confirmed participant exactly once
async function awardXpIfEnded(zone: { id: string; endDate: Date | null }) {
  if (!zone.endDate || new Date() <= zone.endDate) return;

  const unawarded = await prisma.zoneParticipant.findMany({
    where: { zoneId: zone.id, status: "CONFIRMED", xpAwarded: false },
  });
  if (unawarded.length === 0) return;

  await prisma.$transaction([
    ...unawarded.map((p) =>
      prisma.profile.updateMany({
        where: { userId: p.userId },
        data: { xp: { increment: PARTICIPATION_XP } },
      })
    ),
    prisma.zoneParticipant.updateMany({
      where: { id: { in: unawarded.map((p) => p.id) } },
      data: { xpAwarded: true },
    }),
  ]);
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const zone = await prisma.sportZone.findUnique({ where: { id } });
    if (!zone) {
      return new NextResponse("Zone not found", { status: 404 });
    }

    await awardXpIfEnded(zone);

    const participants = await prisma.zoneParticipant.findMany({
      where: { zoneId: id },
      include: {
        user: { include: { profile: true } },
      },
      orderBy: { scannedAt: "desc" },
    });

    return NextResponse.json(
      participants.map((p) => ({
        id: p.id,
        userId: p.userId,
        status: p.status,
        scannedAt: p.scannedAt,
        confirmedAt: p.confirmedAt,
        xpAwarded: p.xpAwarded,
        name: p.user.profile?.name ?? p.user.name ?? null,
        avatarUrl: p.user.profile?.avatarUrl ?? p.user.image ?? null,
        level: p.user.profile?.level ?? 1,
      }))
    );
  } catch (error) {
    console.error("Zone participants GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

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
    const { participantId, status } = await req.json();

    if (!participantId || !["CONFIRMED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "participantId and a valid status (CONFIRMED or REJECTED) are required" }, { status: 400 });
    }

    const zone = await prisma.sportZone.findUnique({ where: { id } });
    if (!zone) {
      return new NextResponse("Zone not found", { status: 404 });
    }
    if (zone.creatorId !== session.user.id) {
      return NextResponse.json({ error: "Only the zone creator can confirm participants" }, { status: 403 });
    }

    const participant = await prisma.zoneParticipant.findUnique({ where: { id: participantId } });
    if (!participant || participant.zoneId !== id) {
      return NextResponse.json({ error: "Participant not found in this zone" }, { status: 404 });
    }

    const updated = await prisma.zoneParticipant.update({
      where: { id: participantId },
      data: {
        status,
        confirmedAt: status === "CONFIRMED" ? new Date() : null,
        confirmedBy: session.user.id,
      },
    });

    // If the zone already ended, award XP immediately on confirmation
    await awardXpIfEnded(zone);

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Zone participants PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
