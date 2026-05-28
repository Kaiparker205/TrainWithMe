import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userRole = await prisma.userRole.findFirst({
      where: { userId: session.user.id, role: "SUPER_ADMIN" },
    });
    if (!userRole) return new NextResponse("Forbidden", { status: 403 });

    const [workoutLogs, posts, guildJoins, achievements] = await Promise.all([
      prisma.workoutLog.findMany({
        take: 50,
        orderBy: { loggedAt: "desc" },
        select: {
          title: true,
          loggedAt: true,
          user: {
            select: { profile: { select: { name: true, avatarUrl: true } } },
          },
        },
      }),

      prisma.communityPost.findMany({
        take: 50,
        orderBy: { createdAt: "desc" },
        select: {
          content: true,
          createdAt: true,
          user: {
            select: { profile: { select: { name: true, avatarUrl: true } } },
          },
        },
      }),

      prisma.guildMember.findMany({
        take: 50,
        orderBy: { joinedAt: "desc" },
        select: {
          joinedAt: true,
          guild: { select: { name: true } },
          user: {
            select: { profile: { select: { name: true, avatarUrl: true } } },
          },
        },
      }),

      prisma.userAchievement.findMany({
        take: 50,
        orderBy: { unlockedAt: "desc" },
        select: {
          unlockedAt: true,
          achievement: { select: { name: true } },
          user: {
            select: { profile: { select: { name: true, avatarUrl: true } } },
          },
        },
      }),
    ]);

    const logs = [
      ...workoutLogs.map((w) => ({
        type: "workout",
        user_name: w.user.profile?.name ?? "Unknown",
        avatar_url: w.user.profile?.avatarUrl ?? null,
        description: `Logged a workout: ${w.title}`,
        timestamp: w.loggedAt.toISOString(),
      })),
      ...posts.map((p) => ({
        type: "post",
        user_name: p.user.profile?.name ?? "Unknown",
        avatar_url: p.user.profile?.avatarUrl ?? null,
        description: `Posted: ${p.content.slice(0, 80)}${p.content.length > 80 ? "…" : ""}`,
        timestamp: p.createdAt.toISOString(),
      })),
      ...guildJoins.map((g) => ({
        type: "guild_join",
        user_name: g.user.profile?.name ?? "Unknown",
        avatar_url: g.user.profile?.avatarUrl ?? null,
        description: `Joined guild: ${g.guild.name}`,
        timestamp: g.joinedAt.toISOString(),
      })),
      ...achievements.map((a) => ({
        type: "achievement",
        user_name: a.user.profile?.name ?? "Unknown",
        avatar_url: a.user.profile?.avatarUrl ?? null,
        description: `Unlocked achievement: ${a.achievement.name}`,
        timestamp: a.unlockedAt.toISOString(),
      })),
    ];

    logs.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return NextResponse.json(logs.slice(0, 100));
  } catch (error) {
    console.error("[ADMIN_ACTIVITY_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
