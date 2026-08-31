import { PrismaClient } from "@prisma/client";
import { addGuildXP } from "@/lib/challenges";

const BASE_WORKOUT_XP = 20; // XP awarded per workout (multiplied by streak multiplier)

/**
 * Call this inside a Prisma transaction whenever a workout is logged.
 * - Increments or resets the streak counter
 * - Updates longestStreak and XP multiplier
 * - Awards base XP every workout (×streak multiplier)
 * - Awards bonus XP for any newly crossed streak milestones (once per milestone)
 */
export async function updateWorkoutStreak(
  userId: string,
  tx: Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">
) {
  const todayUTC = new Date();
  todayUTC.setUTCHours(0, 0, 0, 0);

  const existing = await tx.workoutStreak.findUnique({ where: { userId } });

  const previousStreak = existing?.currentStreak ?? 0;
  let currentStreak = 1;
  let longestStreak = existing?.longestStreak ?? 0;

  if (existing?.lastWorkoutAt) {
    const last = new Date(existing.lastWorkoutAt);
    last.setUTCHours(0, 0, 0, 0);
    const diffDays = Math.round(
      (todayUTC.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) {
      // Already logged today — nothing to change
      return existing;
    } else if (diffDays === 1) {
      currentStreak = previousStreak + 1;
    } else {
      currentStreak = 1;
    }
  }

  if (currentStreak > longestStreak) longestStreak = currentStreak;

  // +0.1x per full week, capped at 3.0x
  const multiplier = Math.min(1.0 + Math.floor(currentStreak / 7) * 0.1, 3.0);

  const updatedStreak = await tx.workoutStreak.upsert({
    where: { userId },
    create: { userId, currentStreak, longestStreak, multiplier, lastWorkoutAt: todayUTC },
    update: { currentStreak, longestStreak, multiplier, lastWorkoutAt: todayUTC },
  });

  // ── Award base workout XP (scaled by multiplier) ───────────────────────────
  const workoutXP = Math.round(BASE_WORKOUT_XP * multiplier);
  const workoutReason = `💪 Workout logged (${currentStreak} day streak)`;
  await tx.xPTransaction.create({ data: { userId, amount: workoutXP, reason: workoutReason } });
  await addGuildXP(tx, userId, workoutXP);

  const profileForBase = await tx.profile.findUnique({ where: { userId } });
  if (profileForBase) {
    const newXP = profileForBase.xp + workoutXP;
    const newLevel = Math.floor(newXP / 100) + 1;
    const rank = await tx.rank.findFirst({
      where: { minLevel: { lte: newLevel } },
      orderBy: { minLevel: "desc" },
    });
    await tx.profile.update({
      where: { userId },
      data: { xp: newXP, level: newLevel, ...(rank ? { rankId: rank.id } : {}) },
    });
  }

  // ── Award milestone XP ─────────────────────────────────────────────────────
  // Find milestones just crossed (previousStreak was below, new streak is at or above)
  const crossedMilestones = await tx.streakMilestone.findMany({
    where: {
      dayThreshold: { gt: previousStreak, lte: currentStreak },
      bonusXp: { gt: 0 },
    },
  });

  for (const milestone of crossedMilestones) {
    const reason = `🔥 Streak Milestone: ${milestone.dayThreshold} days`;

    // Skip if already awarded (handles streak breaking and rebuilding)
    const alreadyAwarded = await tx.xPTransaction.findFirst({
      where: { userId, reason },
    });
    if (alreadyAwarded) continue;

    // Record the XP transaction
    await tx.xPTransaction.create({
      data: { userId, amount: milestone.bonusXp, reason },
    });
    await addGuildXP(tx, userId, milestone.bonusXp);

    // Update profile XP and level
    const profile = await tx.profile.findUnique({ where: { userId } });
    if (!profile) continue;

    const newXP = profile.xp + milestone.bonusXp;
    const newLevel = Math.floor(newXP / 100) + 1;

    // Find matching rank for new level
    const rank = await tx.rank.findFirst({
      where: { minLevel: { lte: newLevel } },
      orderBy: { minLevel: "desc" },
    });

    await tx.profile.update({
      where: { userId },
      data: {
        xp: newXP,
        level: newLevel,
        ...(rank ? { rankId: rank.id } : {}),
      },
    });
  }

  return updatedStreak;
}
