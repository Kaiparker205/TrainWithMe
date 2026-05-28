import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const streak = await prisma.workoutStreak.findUnique({
      where: { userId: session.user.id },
    });

    const currentStreak = streak?.currentStreak ?? 0;

    // Return streak milestones the user has already reached
    const milestones = await prisma.streakMilestone.findMany({
      where: { dayThreshold: { lte: currentStreak } },
      orderBy: { dayThreshold: "asc" },
    });

    return NextResponse.json(milestones);
  } catch (error) {
    console.error("Streak Milestones GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// Milestone XP is now awarded automatically server-side in lib/streak.ts
// when updateWorkoutStreak() is called. This endpoint just returns
// which milestones the user has reached so the frontend can display them.
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const streak = await prisma.workoutStreak.findUnique({
      where: { userId: session.user.id },
    });
    const currentStreak = streak?.currentStreak ?? 0;

    const milestones = await prisma.streakMilestone.findMany({
      where: { dayThreshold: { lte: currentStreak } },
      orderBy: { dayThreshold: "asc" },
    });

    return NextResponse.json(milestones);
  } catch (error) {
    console.error("Streaks milestones POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
