import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { addGuildXP } from "@/lib/challenges";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userId = session.user.id;

    // Get all achievements and user's earned ones
    const achievements = await prisma.achievement.findMany();
    const earned = await prisma.userAchievement.findMany({
      where: { userId },
      select: { achievementId: true },
    });
    const profile = await prisma.profile.findUnique({ where: { userId } });

    const earnedIds = new Set(earned.map((e) => e.achievementId));
    const newAchievements: any[] = [];

    // Adapting the Supabase queries to Prisma Schema alternatives
    // workouts_logged -> use TrainingVideo count 
    // streak_days -> use WorkoutStreak longestStreak 
    // xp_earned -> profile.xp
    // guilds_joined -> GuildMember count
    // events_created -> GuildEventParticipant count (since creator doesn't exist)
    
    const [
      videoCount,
      workoutLogCount,
      streak,
      guildCount,
      eventCount
    ] = await Promise.all([
      prisma.trainingVideo.count({ where: { userId } }),
      prisma.workoutLog.count({ where: { userId } }),
      prisma.workoutStreak.findFirst({ where: { userId } }),
      prisma.guildMember.count({ where: { userId } }),
      prisma.guildEventParticipant.count({ where: { userId } }),
    ]);

    const stats: Record<string, number> = {
      workouts_logged: videoCount + workoutLogCount,
      streak_days: streak?.longestStreak || 0,
      xp_earned: profile?.xp || 0,
      guilds_joined: guildCount,
      events_created: eventCount,
    };

    let totalNewXP = 0;

    // We process awarding in a transaction bundle
    await prisma.$transaction(async (tx) => {
      for (const achievement of achievements) {
        if (earnedIds.has(achievement.id)) continue;

        const currentValue = stats[achievement.requirement_type] || 0;
        if (currentValue >= achievement.requirement_value) {
          // Award achievement
          await tx.userAchievement.create({
            data: { userId, achievementId: achievement.id },
          });

          // Award XP
          await tx.xPTransaction.create({
            data: {
              userId,
              amount: achievement.xp_reward,
              reason: `🏆 Achievement: ${achievement.name}`,
            },
          });

          newAchievements.push(achievement);
          totalNewXP += achievement.xp_reward;
        }
      }

      if (totalNewXP > 0) {
        await addGuildXP(tx, userId, totalNewXP);
      }

      // Update profile XP if any achievements earned
      if (newAchievements.length > 0 && profile) {
        const newXP = (profile.xp || 0) + totalNewXP;
        const newLevel = Math.floor(newXP / 100) + 1;
        
        let rankName = "Bronze";
        if (newLevel >= 200) rankName = "Champion";
        else if (newLevel >= 100) rankName = "Diamond";
        else if (newLevel >= 50) rankName = "Platinum";
        else if (newLevel >= 25) rankName = "Gold";
        else if (newLevel >= 10) rankName = "Silver";

        const rank = await tx.rank.findUnique({ where: { name: rankName } });

        await tx.profile.update({
          where: { userId },
          data: {
             xp: newXP, 
             level: newLevel,
             ...(rank && { rankId: rank.id })
          },
        });
      }
    });

    return NextResponse.json(newAchievements);
  } catch (error) {
    console.error("[ACHIEVEMENTS_CHECK_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
