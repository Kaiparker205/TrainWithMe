import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { addGuildXP } from "@/lib/challenges";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { achievementId } = await req.json();
    if (!achievementId) {
      return new NextResponse("Missing achievementId", { status: 400 });
    }

    const userId = session.user.id;

    // Check if already earned
    const existing = await prisma.userAchievement.findUnique({
      where: {
        userId_achievementId: {
          userId,
          achievementId,
        },
      },
    });

    if (existing) {
      return NextResponse.json({ message: "Already earned", data: null });
    }

    // Get achievement
    const achievement = await prisma.achievement.findUnique({
      where: { id: achievementId },
    });

    if (!achievement) {
      return new NextResponse("Achievement not found", { status: 404 });
    }

    // Run transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Award achievement
      const userAch = await tx.userAchievement.create({
        data: {
          userId,
          achievementId,
        },
      });

      // 2. Award XP
      await tx.xPTransaction.create({
        data: {
          userId,
          amount: achievement.xp_reward,
          reason: `🏆 Achievement: ${achievement.name}`,
        },
      });
      await addGuildXP(tx, userId, achievement.xp_reward);

      // 3. Update profile
      const profile = await tx.profile.findUnique({
        where: { userId },
      });

      if (profile) {
        const newXP = (profile.xp || 0) + achievement.xp_reward;
        const newLevel = Math.floor(newXP / 100) + 1;
        let rankName = "Bronze";
        if (newLevel >= 200) rankName = "Champion";
        else if (newLevel >= 100) rankName = "Diamond";
        else if (newLevel >= 50) rankName = "Platinum";
        else if (newLevel >= 25) rankName = "Gold";
        else if (newLevel >= 10) rankName = "Silver";

        // Find rank by name instead of inserting a string
        const rank = await tx.rank.findUnique({ where: { name: rankName } });

        await tx.profile.update({
          where: { userId },
          data: {
            xp: newXP,
            level: newLevel,
            ...(rank && { rankId: rank.id }),
          },
        });
      }

      return userAch;
    });

    return NextResponse.json({ data: result, achievement });
  } catch (error) {
    console.error("[ACHIEVEMENTS_EARN_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
