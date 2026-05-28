import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const entries = await prisma.guildChallengeEntry.findMany({
      where: { challengeId: id },
      include: {
        guild: {
          select: { id: true, name: true, logoUrl: true, _count: { select: { members: true } } }
        }
      },
      orderBy: { score: "desc" },
      take: 10,
    });

    const mappedEntries = entries.map((entry) => ({
      id: entry.id,
      challenge_id: entry.challengeId,
      guild_id: entry.guildId,
      current_progress: entry.score,
      rank_position: entry.rank,
      created_at: entry.createdAt.toISOString(),
      updated_at: entry.updatedAt.toISOString(),
      guilds: {
        id: entry.guild.id,
        name: entry.guild.name,
        logoUrl: entry.guild.logoUrl,
        memberCount: entry.guild._count.members,
      }
    }));

    return NextResponse.json(mappedEntries);
  } catch (error) {
    console.error("Challenge Leaderboard GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
