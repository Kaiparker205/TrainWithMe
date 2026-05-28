import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const targetUserId = searchParams.get("userId") || session.user.id;

    const userAchievements = await prisma.userAchievement.findMany({
      where: {
        userId: targetUserId,
      },
      include: {
        achievement: true,
      },
      orderBy: {
        unlockedAt: 'desc',
      },
    });

    // Map `unlockedAt` to `achieved_at` to match frontend interface
    const mapped = userAchievements.map(ua => ({
      ...ua,
      achieved_at: ua.unlockedAt,
    }));

    return NextResponse.json(mapped);
  } catch (error) {
    console.error("[USER_ACHIEVEMENTS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
