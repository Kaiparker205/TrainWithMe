import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { addGuildXP } from "@/lib/challenges";

const DAILY_LOGIN_XP = 25;

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userId = session.user.id;

    const profile = await prisma.profile.findUnique({ where: { userId } });
    if (!profile) {
      return new NextResponse("Profile not found", { status: 404 });
    }

    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    if (profile.lastLoginAt) {
      const lastUTC = new Date(Date.UTC(
        profile.lastLoginAt.getUTCFullYear(),
        profile.lastLoginAt.getUTCMonth(),
        profile.lastLoginAt.getUTCDate(),
      ));
      if (lastUTC.getTime() === todayUTC.getTime()) {
        return NextResponse.json({ claimed: false });
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.xPTransaction.create({
        data: { userId, amount: DAILY_LOGIN_XP, reason: "Daily Login Bonus" },
      });
      await addGuildXP(tx, userId, DAILY_LOGIN_XP);

      const newXP = profile.xp + DAILY_LOGIN_XP;
      const newLevel = Math.floor(newXP / 100) + 1;

      const rank = await tx.rank.findFirst({
        where: { minLevel: { lte: newLevel } },
        orderBy: { minLevel: "desc" },
      });

      return tx.profile.update({
        where: { userId },
        data: {
          xp: newXP,
          level: newLevel,
          rankId: rank?.id ?? profile.rankId,
          lastLoginAt: now,
        },
      });
    });

    return NextResponse.json({ claimed: true, xpAwarded: DAILY_LOGIN_XP, newXP: result.xp });
  } catch (error) {
    console.error("Daily login error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
