import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

export async function GET() {
  try {
    const guard = await requirePageRole("/admin");
    if (guard.error) return guard.error;

    const [totalUsers, totalZones, totalGuilds, activeChallenges] = await Promise.all([
      prisma.profile.count(),
      prisma.sportZone.count(),
      prisma.guild.count(),
      prisma.weeklyChallenge.count({
        where: {
          endDate: {
            gte: new Date(),
          },
        },
      }),
    ]);

    return NextResponse.json({
      totalUsers,
      totalZones,
      totalGuilds,
      activeChallenges,
    });
  } catch (error) {
    console.error("[ADMIN_STATS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
