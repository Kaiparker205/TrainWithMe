import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [progress, streak, profile, count] = await Promise.all([
      prisma.userProgress.findMany({
        where: { userId: id },
        orderBy: { recordedAt: "desc" },
        take: 20,
      }),
      prisma.workoutStreak.findUnique({
        where: { userId: id },
      }),
      prisma.profile.findUnique({
        where: { userId: id },
        include: { rank: true }
      }),
      prisma.userProgress.count({
        where: { userId: id }
      })
    ]);

    return NextResponse.json({
      clientId: id,
      clientName: profile?.name || "Unknown",
      avatar: profile?.avatarUrl,
      rank: profile?.rank?.name || "Bronze",
      level: profile?.level || 1,
      currentStreak: streak?.currentStreak || 0,
      longestStreak: streak?.longestStreak || 0,
      multiplier: streak?.multiplier || 1,
      totalWorkouts: count,
      recentProgress: progress,
    });
  } catch (error) {
    console.error("Client Progress GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
