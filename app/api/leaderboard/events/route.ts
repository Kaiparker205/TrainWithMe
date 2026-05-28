import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    const events = await prisma.guildEvent.findMany({
      where: {
        startTime: { gte: new Date() }
      },
      include: {
        guild: true,
        _count: {
          select: { participants: true }
        }
      },
      orderBy: { startTime: "asc" },
      take: limit,
    });

    return NextResponse.json(events.map((e, i) => ({
      rank: i + 1,
      id: e.id,
      title: e.title,
      type: "GUILD_EVENT", 
      xpReward: 100, // placeholder as it's not in schema yet
      startDate: e.startTime.toISOString(),
      guildName: e.guild.name,
      guildIcon: e.guild.logoUrl,
      participants: e._count.participants,
    })));
  } catch (error) {
    console.error("Leaderboard Events error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
