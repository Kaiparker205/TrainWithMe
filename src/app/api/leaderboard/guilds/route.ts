import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    const guilds = await prisma.guild.findMany({
      include: {
        members: {
          include: {
            user: { include: { profile: true } }
          },
          where: { role: "LEADER" },
          take: 1
        },
        _count: {
          select: { members: true }
        }
      },
      orderBy: { xp: "desc" },
      take: limit,
    });

    return NextResponse.json(guilds.map((g, i) => ({
      rank: i + 1,
      id: g.id,
      name: g.name,
      icon: g.logoUrl,
      members: g._count.members,
      xp: g.xp,
      leader: g.members[0]?.user.profile?.name || "Unknown",
    })));
  } catch (error) {
    console.error("Leaderboard Guilds error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
