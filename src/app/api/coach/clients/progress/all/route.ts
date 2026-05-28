import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const clients = await prisma.coachClient.findMany({
      where: { coachId: session.user.id },
      include: {
        client: {
          include: {
            profile: { include: { rank: true } },
            streaks: true,
            progress: {
              where: {
                recordedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
              }
            }
          }
        }
      },
    });

    const results = clients.map(c => ({
      clientId: c.clientId,
      clientName: c.client.profile?.name || "Unknown",
      avatar: c.client.profile?.avatarUrl,
      rank: c.client.profile?.rank?.name || "Bronze",
      level: c.client.profile?.level || 1,
      currentStreak: c.client.streaks[0]?.currentStreak || 0,
      longestStreak: c.client.streaks[0]?.longestStreak || 0,
      multiplier: c.client.streaks[0]?.multiplier || 1,
      lastWorkout: c.client.streaks[0]?.lastWorkoutAt,
      workoutsThisWeek: c.client.progress.length,
    }));

    return NextResponse.json(results);
  } catch (error) {
    console.error("All Clients Progress GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
