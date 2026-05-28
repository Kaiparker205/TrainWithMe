import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const userId = session.user.id;

  const [profile, videoCount, workoutLogCount, streak, guildCount, eventCount] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.trainingVideo.count({ where: { userId } }),
    prisma.workoutLog.count({ where: { userId } }),
    prisma.workoutStreak.findFirst({ where: { userId } }),
    prisma.guildMember.count({ where: { userId } }),
    prisma.guildEventParticipant.count({ where: { userId } }),
  ]);

  return NextResponse.json({
    workouts_logged: videoCount + workoutLogCount,
    streak_days: streak?.longestStreak ?? 0,
    xp_earned: profile?.xp ?? 0,
    guilds_joined: guildCount,
    events_created: eventCount,
  });
}
