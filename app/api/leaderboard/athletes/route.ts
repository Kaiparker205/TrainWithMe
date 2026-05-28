import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    const athletes = await prisma.profile.findMany({
      select: {
        userId: true,
        name: true,
        avatarUrl: true,
        level: true,
        xp: true,
        rank: {
          select: { name: true }
        }
      },
      orderBy: { xp: "desc" },
      take: limit,
    });

    return NextResponse.json(athletes.map((p, i) => ({
      rank: i + 1,
      userId: p.userId,
      name: p.name || "Unknown",
      avatar: p.avatarUrl,
      rankTitle: p.rank?.name || "Bronze",
      level: p.level,
      xp: p.xp,
    })));
  } catch (error) {
    console.error("Leaderboard Athletes error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
