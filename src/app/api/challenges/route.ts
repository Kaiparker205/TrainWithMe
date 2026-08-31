import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { settleEndedChallenges } from "@/lib/challenges";

const mapChallengeToFrontend = (challenge: any) => ({
  id: challenge.id,
  title: challenge.title,
  description: challenge.description,
  challenge_type: challenge.type,
  target_value: challenge.targetValue,
  xp_reward: challenge.xpReward,
  start_date: challenge.startDate.toISOString(),
  end_date: challenge.endDate.toISOString(),
  is_active: challenge.isActive,
  created_at: challenge.createdAt.toISOString(),
  updated_at: challenge.updatedAt.toISOString(),
});

export async function GET() {
  try {
    // Pay out any challenge that has ended since the last visit
    await settleEndedChallenges();

    const challenges = await prisma.weeklyChallenge.findMany({
      orderBy: { startDate: "asc" },
    });

    return NextResponse.json(challenges.map(mapChallengeToFrontend));
  } catch (error) {
    console.error("Challenges GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      title,
      description,
      challenge_type,
      target_value,
      xp_reward,
      start_date,
      end_date,
      is_active,
    } = body;

    const challenge = await prisma.weeklyChallenge.create({
      data: {
        title,
        description,
        type: challenge_type,
        targetValue: target_value,
        xpReward: xp_reward,
        startDate: new Date(start_date),
        endDate: new Date(end_date),
        isActive: is_active ?? true,
      },
    });

    return NextResponse.json(mapChallengeToFrontend(challenge));
  } catch (error) {
    console.error("Challenges POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
