import { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Tx = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">;

/**
 * Guild levels: reaching the next level costs (current level × 1000) XP.
 */
async function incrementGuildXP(tx: Tx, guildId: string, amount: number) {
  const guild = await tx.guild.update({
    where: { id: guildId },
    data: { xp: { increment: amount } },
  });

  let level = 1;
  let remaining = guild.xp;
  while (remaining >= level * 1000) {
    remaining -= level * 1000;
    level++;
  }
  if (level !== guild.level) {
    await tx.guild.update({ where: { id: guildId }, data: { level } });
  }
}

/**
 * Call inside the same transaction that awards XP to a user.
 * The earned amount also grows the user's guild: it is added to the
 * guild's own XP/level and to the score of every running challenge
 * the guild has joined.
 */
export async function addGuildXP(tx: Tx, userId: string, amount: number) {
  if (amount <= 0) return;

  const membership = await tx.guildMember.findFirst({ where: { userId } });
  if (!membership) return;

  await incrementGuildXP(tx, membership.guildId, amount);

  const now = new Date();
  await tx.guildChallengeEntry.updateMany({
    where: {
      guildId: membership.guildId,
      challenge: {
        isActive: true,
        settledAt: null,
        startDate: { lte: now },
        endDate: { gte: now },
      },
    },
    data: { score: { increment: amount } },
  });
}

// Podium shares of the challenge XP reward: 1st 100%, 2nd 50%, 3rd 25%
const REWARD_SHARES = [1, 0.5, 0.25];
const REWARD_LABELS = ["🏆 Challenge won", "🥈 Challenge 2nd place", "🥉 Challenge 3rd place"];

/**
 * Settles every challenge whose end date has passed:
 * ranks the guild entries by score and pays the challenge XP reward
 * to the members of the top three guilds (100% / 50% / 25%).
 * Safe to call repeatedly — each challenge is settled exactly once
 * (guarded by settledAt).
 */
export async function settleEndedChallenges() {
  const now = new Date();
  const ended = await prisma.weeklyChallenge.findMany({
    where: { endDate: { lt: now }, settledAt: null },
  });

  for (const challenge of ended) {
    try {
      await prisma.$transaction(async (tx) => {
        // Claim the challenge atomically so concurrent requests can't pay twice
        const claimed = await tx.weeklyChallenge.updateMany({
          where: { id: challenge.id, settledAt: null },
          data: { settledAt: new Date(), isActive: false },
        });
        if (claimed.count === 0) return;

        const entries = await tx.guildChallengeEntry.findMany({
          where: { challengeId: challenge.id },
          orderBy: { score: "desc" },
        });

        for (let i = 0; i < entries.length; i++) {
          await tx.guildChallengeEntry.update({
            where: { id: entries[i].id },
            data: { rank: i + 1 },
          });
        }

        if (challenge.xpReward <= 0) return;

        for (let place = 0; place < Math.min(entries.length, REWARD_SHARES.length); place++) {
          const entry = entries[place];
          if (entry.score <= 0) break; // entries are sorted by score — nothing below is eligible

          const amount = Math.round(challenge.xpReward * REWARD_SHARES[place]);
          if (amount <= 0) continue;

          const members = await tx.guildMember.findMany({ where: { guildId: entry.guildId } });
          const reason = `${REWARD_LABELS[place]}: ${challenge.title}`;

          for (const member of members) {
            await tx.xPTransaction.create({
              data: { userId: member.userId, amount, reason },
            });

            const profile = await tx.profile.findUnique({ where: { userId: member.userId } });
            if (!profile) continue;

            const newXP = profile.xp + amount;
            const newLevel = Math.floor(newXP / 100) + 1;
            const rank = await tx.rank.findFirst({
              where: { minLevel: { lte: newLevel } },
              orderBy: { minLevel: "desc" },
            });

            await tx.profile.update({
              where: { userId: member.userId },
              data: { xp: newXP, level: newLevel, ...(rank ? { rankId: rank.id } : {}) },
            });
          }

          // The podium finish also grows the guild itself
          await incrementGuildXP(tx, entry.guildId, amount * members.length);
        }
      });
    } catch (error) {
      console.error(`Challenge settlement error (${challenge.id}):`, error);
    }
  }
}
