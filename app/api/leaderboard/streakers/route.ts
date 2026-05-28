import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    const streakers = await prisma.workoutStreak.findMany({
      include: {
        user: {
          include: {
            profile: {
              include: { rank: true }
            }
          }
        }
      },
      orderBy: { currentStreak: "desc" },
      take: limit,
    });

    return NextResponse.json(streakers.map((s, i) => ({
      rank: i + 1,
      userId: s.userId,
      name: s.user.profile?.name || "Unknown",
      avatar: s.user.profile?.avatarUrl,
      currentStreak: s.currentStreak,
      longestStreak: s.longestStreak,
      multiplier: s.multiplier,
      rankTitle: s.user.profile?.rank?.name || "Bronze",
    })));
  } catch (error) {
    console.error("Leaderboard Streakers error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
