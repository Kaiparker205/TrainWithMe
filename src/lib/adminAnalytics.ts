import { prisma } from "@/lib/prisma";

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

// ─── Data gathering (shared by the analytics API and the AI insights API) ─────

export async function getAdminAnalytics(days: number) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const last7 = new Date();
  last7.setDate(last7.getDate() - 7);

  const dateRange = buildDateRange(days);

  const [
    userGrowthRaw,
    workoutsByDayRaw,
    postsByDayRaw,
    xpByDayRaw,
    activeStreaks,
    totalWorkouts,
    totalPosts,
    streakSum,
    totalUsers,
    zones,
    topProfiles,
    roleCounts,
    usersWithRolesRaw,
    activeUsers7dRaw,
    newUsers,
    bannedUsers,
    vipMembers,
    coaches,
    topGuilds,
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

    // XP earned per day
    prisma.$queryRaw<{ date: unknown; total: bigint | number | null }[]>`
      SELECT DATE(createdAt) AS date, SUM(amount) AS total
      FROM XPTransaction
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

    // Users per role
    prisma.userRole.groupBy({ by: ["role"], _count: { role: true } }),

    // Distinct users holding at least one role (rest count as USER)
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT userId) AS count FROM UserRole
    `,

    // Distinct users who logged a workout in the last 7 days
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT userId) AS count
      FROM WorkoutLog
      WHERE loggedAt >= ${last7}
    `,

    // New users in period
    prisma.user.count({ where: { createdAt: { gte: since } } }),

    // Banned users
    prisma.user.count({ where: { isBanned: true } }),

    // VIP members
    prisma.profile.count({ where: { isVip: true } }),

    // Coaches
    prisma.profile.count({ where: { isCoach: true } }),

    // Top guilds by member count
    prisma.guild.findMany({
      select: {
        name: true,
        xp: true,
        level: true,
        _count: { select: { members: true } },
      },
      orderBy: { members: { _count: "desc" } },
      take: 10,
    }),
  ]);

  // ── Timelines (fill zeros for missing days) ───────────────────────────────

  const userGrowthMap = new Map(
    userGrowthRaw.map((r) => [toDateStr(r.date), Number(r.count)])
  );
  const userGrowth = dateRange.map((date) => ({
    date,
    count: userGrowthMap.get(date) ?? 0,
  }));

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

  const xpMap = new Map(
    xpByDayRaw.map((r) => [toDateStr(r.date), Number(r.total ?? 0)])
  );
  const xpPerDay = dateRange.map((date) => ({
    date,
    xp: xpMap.get(date) ?? 0,
  }));

  // ── Engagement metrics ─────────────────────────────────────────────────────

  const avgSessionsPerUser =
    totalUsers > 0 ? Math.round((totalWorkouts / totalUsers) * 10) / 10 : 0;

  const engagementMetrics = {
    dailyActiveUsers: activeStreaks,
    avgSessionsPerUser,
    totalWorkouts,
    totalPosts,
    totalChallengesCompleted: streakSum._sum.currentStreak ?? 0,
    totalUsers,
    newUsers,
    activeUsers7d: Number(activeUsers7dRaw[0]?.count ?? 0),
    bannedUsers,
    vipMembers,
    coaches,
  };

  // ── Distributions & rankings ───────────────────────────────────────────────

  const usersWithRoles = Number(usersWithRolesRaw[0]?.count ?? 0);
  const roleDistribution = [
    ...roleCounts.map((r) => ({ role: r.role as string, count: r._count.role })),
    { role: "USER (no role)", count: Math.max(totalUsers - usersWithRoles, 0) },
  ].filter((r) => r.count > 0);

  const zoneStats = zones.map((z) => ({
    zone: z.name,
    members: z._count.members,
    posts: z._count.posts,
  }));

  const topUsers = topProfiles
    .filter((p) => p.name)
    .map((p) => ({
      name: p.name!,
      xp: p.xp,
      level: p.level,
    }));

  const guildStats = topGuilds.map((g) => ({
    guild: g.name,
    members: g._count.members,
    xp: g.xp,
    level: g.level,
  }));

  return {
    userGrowth,
    activityTrends,
    xpPerDay,
    engagementMetrics,
    zoneStats,
    topUsers,
    roleDistribution,
    guildStats,
  };
}

export type AdminAnalytics = Awaited<ReturnType<typeof getAdminAnalytics>>;
