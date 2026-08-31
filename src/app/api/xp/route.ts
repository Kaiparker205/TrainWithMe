import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { addGuildXP } from "@/lib/challenges";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20");

    const transactions = await prisma.xPTransaction.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json(transactions);
  } catch (error) {
    console.error("XP Transactions GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const amount = Number(body.amount);
    const reason = body.reason;
    const userId = session.user.id;

    if (isNaN(amount) || !reason) {
      return new NextResponse("Invalid amount or missing reason", { status: 400 });
    }

    // Run in transaction to ensure consistency
    const result = await prisma.$transaction(async (tx) => {
      // 1. Add transaction record
      await tx.xPTransaction.create({
        data: {
          userId,
          amount,
          reason,
        },
      });
      await addGuildXP(tx, userId, amount);

      // 2. Update profile XP and Level
      const profile = await tx.profile.findUnique({
        where: { userId },
      });

      if (!profile) throw new Error("Profile not found");

      const newXP = profile.xp + amount;
      const newLevel = Math.floor(newXP / 100) + 1;

      // 3. Determine Rank
      let newRankId = profile.rankId;
      const rank = await tx.rank.findFirst({
        where: { minLevel: { lte: newLevel } },
        orderBy: { minLevel: "desc" },
      });
      
      if (rank) {
        newRankId = rank.id;
      }

      const updatedProfile = await tx.profile.update({
        where: { userId },
        data: {
          xp: newXP,
          level: newLevel,
          rankId: newRankId,
        },
      });

      return updatedProfile;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("XP POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
