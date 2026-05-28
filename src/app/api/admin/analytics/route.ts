import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Build an array of YYYY-MM-DD strings for the last `days` days (oldest → newest). */
function buildDateRange(days: number): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push(d.toISOString().slice(0, 10));
  }
  return result;
}

/** Normalise whatever MySQL / Prisma returns for a DATE() column to YYYY-MM-DD. */
function toDateStr(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "string") return v.slice(0, 10);
  return String(v).slice(0, 10);
}

// ─── Route ────────────────────────────────────────────────────────────────────

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userRole = await prisma.userRole.findFirst({
      where: { userId: session.user.id, role: "SUPER_ADMIN" },
    });
    if (!userRole) return new NextResponse("Forbidden", { status: 403 });

    const { searchParams } = new URL(request.url);
    const days = Math.min(Math.max(parseInt(searchParams.get("days") ?? "30"), 1), 365);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const dateRange = buildDateRange(days);

    // ── Parallel queries ────────────────────────────────────────────────────

    const [
      userGrowthRaw,
      workoutsByDayRaw,
      postsByDayRaw,
      activeStreaks,
      totalWorkouts,
      totalPosts,
      streakSum,
      totalUsers,
      zones,
      topProfiles,
    ] = await Promise.all([
      // New user registrations per day
      prisma.$queryRaw<{ date: unknown; count: bigint }[]>`
        SELECT DATE(createdAt) AS date, COUNT(*) AS count
        FROM User
        WHERE createdAt >= ${since}
        GROUP BY DATE(createdAt)
        ORDER BY date ASC
      `,

      // Workout logs per day
      prisma.$queryRaw<{ date: unknown; count: bigint }[]>`
        SELECT DATE(loggedAt) AS date, COUNT(*) AS count
        FROM WorkoutLog
        WHERE loggedAt >= ${since}
        GROUP BY DATE(loggedAt)
        ORDER BY date ASC
      `,

      // Community posts per day
      prisma.$queryRaw<{ date: unknown; count: bigint }[]>`
        SELECT DATE(createdAt) AS date, COUNT(*) AS count
        FROM CommunityPost
        WHERE createdAt >= ${since}
        GROUP BY DATE(createdAt)
        ORDER BY date ASC
      `,

      // Users with an active streak
      prisma.workoutStreak.count({ where: { currentStreak: { gt: 0 } } }),

      // Total workout logs in period
      prisma.workoutLog.count({ where: { loggedAt: { gte: since } } }),

      // Total posts in period
      prisma.communityPost.count({ where: { createdAt: { gte: since } } }),

      // Sum of all current streaks (shown as "combined streaks")
      prisma.workoutStreak.aggregate({ _sum: { currentStreak: true } }),

      // Total registered users
      prisma.user.count(),

      // Zone stats: members + posts count
      prisma.sportZone.findMany({
        select: {
          name: true,
          _count: { select: { members: true, posts: true } },
        },
        orderBy: { members: { _count: "desc" } },
        take: 10,
      }),

      // Top profiles by XP
      prisma.profile.findMany({
        select: { name: true, xp: true, level: true },
        orderBy: { xp: "desc" },
        take: 10,
      }),
    ]);

    // ── Build userGrowth (fill zeros for missing days) ──────────────────────

    const userGrowthMap = new Map(
      userGrowthRaw.map((r) => [toDateStr(r.date), Number(r.count)])
    );
    const userGrowth = dateRange.map((date) => ({
      date,
      count: userGrowthMap.get(date) ?? 0,
    }));

    // ── Build activityTrends (merge workouts + posts per day) ───────────────

    const workoutsMap = new Map(
      workoutsByDayRaw.map((r) => [toDateStr(r.date), Number(r.count)])
    );
    const postsMap = new Map(
      postsByDayRaw.map((r) => [toDateStr(r.date), Number(r.count)])
    );
    const activityTrends = dateRange.map((date) => ({
      date,
      workouts: workoutsMap.get(date) ?? 0,
      posts: postsMap.get(date) ?? 0,
    }));

    // ── Engagement metrics ──────────────────────────────────────────────────

    const avgSessionsPerUser =
      totalUsers > 0 ? Math.round((totalWorkouts / totalUsers) * 10) / 10 : 0;

    const engagementMetrics = {
      dailyActiveUsers: activeStreaks,
      avgSessionsPerUser,
      totalWorkouts,
      totalPosts,
      totalChallengesCompleted: streakSum._sum.currentStreak ?? 0,
    };

    // ── Zone stats ──────────────────────────────────────────────────────────

    const zoneStats = zones.map((z) => ({
      zone: z.name,
      members: z._count.members,
      posts: z._count.posts,
    }));

    // ── Top users ───────────────────────────────────────────────────────────

    const topUsers = topProfiles
      .filter((p) => p.name)
      .map((p) => ({
        name: p.name!,
        xp: p.xp,
        level: p.level,
      }));

    return NextResponse.json({
      userGrowth,
      activityTrends,
      engagementMetrics,
      zoneStats,
      topUsers,
    });
  } catch (error) {
    console.error("[ADMIN_ANALYTICS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
