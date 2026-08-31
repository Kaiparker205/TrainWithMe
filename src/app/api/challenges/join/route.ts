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
    const { challengeId, guildId } = body;
    if (!challengeId || !guildId) {
      return new NextResponse("challengeId and guildId are required", { status: 400 });
    }

    const membership = await prisma.guildMember.findUnique({
      where: { guildId_userId: { guildId, userId: session.user.id } },
    });
    if (!membership) {
      return new NextResponse("You are not a member of this guild", { status: 403 });
    }

    const challenge = await prisma.weeklyChallenge.findUnique({ where: { id: challengeId } });
    if (!challenge) {
      return new NextResponse("Challenge not found", { status: 404 });
    }

    const now = new Date();
    if (!challenge.isActive || challenge.settledAt || now > challenge.endDate) {
      return new NextResponse("This challenge is no longer active", { status: 400 });
    }

    const existing = await prisma.guildChallengeEntry.findUnique({
      where: { challengeId_guildId: { challengeId, guildId } },
    });
    if (existing) {
      return new NextResponse("Your guild already joined this challenge", { status: 409 });
    }

    const entry = await prisma.guildChallengeEntry.create({
      data: {
        challengeId,
        guildId,
        score: 0,
      },
    });

    return NextResponse.json(entry);
  } catch (error) {
    console.error("Challenge Join error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
