import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const challenge = await prisma.weeklyChallenge.findUnique({
      where: { id },
    });

    if (!challenge) {
      return new NextResponse("Not Found", { status: 404 });
    }

    return NextResponse.json(mapChallengeToFrontend(challenge));
  } catch (error) {
    console.error("Challenge GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    const challenge = await prisma.weeklyChallenge.update({
      where: { id },
      data: {
        title,
        description,
        type: challenge_type,
        targetValue: target_value,
        xpReward: xp_reward,
        startDate: start_date ? new Date(start_date) : undefined,
        endDate: end_date ? new Date(end_date) : undefined,
        isActive: is_active,
      },
    });

    return NextResponse.json(mapChallengeToFrontend(challenge));
  } catch (error) {
    console.error("Challenge PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.weeklyChallenge.delete({
      where: { id },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Challenge DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
