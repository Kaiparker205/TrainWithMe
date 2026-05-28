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
