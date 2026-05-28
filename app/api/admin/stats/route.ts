import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Check if user is SUPER_ADMIN
    const userRole = await prisma.userRole.findFirst({
      where: {
        userId: session.user.id,
        role: "SUPER_ADMIN",
      },
    });

    if (!userRole) {
      return new NextResponse("Forbidden", { status: 403 });
    }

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
