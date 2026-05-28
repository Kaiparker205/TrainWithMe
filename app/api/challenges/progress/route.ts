import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { challengeId, guildId, progressIncrement } = body;

    const entry = await prisma.guildChallengeEntry.findUnique({
      where: {
        challengeId_guildId: {
          challengeId,
          guildId,
        },
      },
    });

    if (!entry) {
      return new NextResponse("Entry not found", { status: 404 });
    }

    const updated = await prisma.guildChallengeEntry.update({
      where: { id: entry.id },
      data: {
        score: { increment: progressIncrement },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Challenge Progress PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
