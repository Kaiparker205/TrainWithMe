import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const streak = await prisma.workoutStreak.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, currentStreak: 0, longestStreak: 0, multiplier: 1.0 },
      update: {},
    });

    return NextResponse.json(streak);
  } catch (error) {
    console.error("Streaks GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
