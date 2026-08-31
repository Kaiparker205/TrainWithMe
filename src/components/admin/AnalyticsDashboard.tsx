"use client";

import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RevenueAnalytics } from "./RevenueAnalytics";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useAnalytics } from "@/hooks/useAnalytics";
import { AIAnalyticsInsights } from "./AIAnalyticsInsights";
import {
  Users,
  Activity,
  TrendingUp,
  MessageSquare,
  Dumbbell,
  Award,
  Flame,
  Crown,
  UserPlus,
  Ban,
  GraduationCap,
  Shield,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

const COLORS = ["#22c55e", "#3b82f6", "#f97316", "#a855f7", "#ec4899"];

export const AnalyticsDashboard = () => {
  const { t } = useTranslation();
  const [timeRange, setTimeRange] = useState(30);
  const { data: analytics, isLoading } = useAnalytics(timeRange);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!analytics) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Revenue Analytics from Stripe */}
      <RevenueAnalytics />

      {/* Time Range Selector */}
      <div className="flex justify-end">
        <Select
          value={timeRange.toString()}
          onValueChange={(v) => setTimeRange(parseInt(v))}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">{t("admin.range.last7", "Last 7 days")}</SelectItem>
            <SelectItem value="14">{t("admin.range.last14", "Last 14 days")}</SelectItem>
            <SelectItem value="30">{t("admin.range.last30", "Last 30 days")}</SelectItem>
            <SelectItem value="90">{t("admin.range.last90", "Last 90 days")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Engagement Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Flame className="w-3 h-3" />
              {t("admin.metrics.activeUsers", "Active Users")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">
              {analytics.engagementMetrics.dailyActiveUsers}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.activeStreaks", "with active streaks")}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Dumbbell className="w-3 h-3" />
              {t("admin.metrics.totalWorkouts", "Total Workouts")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">
              {analytics.engagementMetrics.totalWorkouts}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.sessionsLogged", "sessions logged")}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              {t("admin.metrics.totalPosts", "Total Posts")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-400">
              {analytics.engagementMetrics.totalPosts}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.communityPosts", "community posts")}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border-orange-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Activity className="w-3 h-3" />
              {t("admin.metrics.avgSessions", "Avg Sessions")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-400">
              {analytics.engagementMetrics.avgSessionsPerUser}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.perUser", "per user")}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-pink-500/10 to-pink-600/5 border-pink-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Award className="w-3 h-3" />
              {t("admin.metrics.streakDays", "Streak Days")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pink-400">
              {analytics.engagementMetrics.totalChallengesCompleted}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.combinedStreaks", "combined streaks")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Community Makeup Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Users className="w-3 h-3" />
              {t("admin.metrics.totalUsers", "Total Users")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.engagementMetrics.totalUsers}</div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.registered", "registered")}</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <UserPlus className="w-3 h-3" />
              {t("admin.metrics.newUsers", "New Users")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">
              +{analytics.engagementMetrics.newUsers}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.inPeriod", "in this period")}</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Zap className="w-3 h-3" />
              {t("admin.metrics.active7d", "Active (7d)")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">
              {analytics.engagementMetrics.activeUsers7d}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.loggedWorkout", "logged a workout")}</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Crown className="w-3 h-3" />
              {t("admin.metrics.vipMembers", "VIP Members")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-400">
              {analytics.engagementMetrics.vipMembers}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.paying", "paying members")}</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <GraduationCap className="w-3 h-3" />
              {t("admin.metrics.coaches", "Coaches")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-400">
              {analytics.engagementMetrics.coaches}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.activeCoaches", "on the platform")}</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Ban className="w-3 h-3" />
              {t("admin.metrics.banned", "Banned")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-400">
              {analytics.engagementMetrics.bannedUsers}
            </div>
            <p className="text-xs text-muted-foreground">{t("admin.metrics.bannedUsers", "banned accounts")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              {t("admin.charts.userGrowth", "User Growth")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                count: { label: t("admin.charts.newUsers", "New Users"), color: "hsl(var(--primary))" },
              }}
              className="h-[300px]"
            >
              <LineChart data={analytics.userGrowth}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="date" 
                  className="text-xs"
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis 
                  className="text-xs"
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))", r: 4 }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Activity Trends Chart */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              {t("admin.charts.activityTrends", "Activity Trends")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                workouts: { label: t("admin.charts.workouts", "Workouts"), color: "#22c55e" },
                posts: { label: t("admin.charts.posts", "Posts"), color: "#3b82f6" },
              }}
              className="h-[300px]"
            >
              <BarChart data={analytics.activityTrends}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis 
                  dataKey="date" 
                  className="text-xs"
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis 
                  className="text-xs"
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="workouts" fill="#22c55e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="posts" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* XP Earned + Role Distribution */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              {t("admin.charts.xpEarned", "XP Earned")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                xp: { label: t("admin.charts.xp", "XP"), color: "#eab308" },
              }}
              className="h-[300px]"
            >
              <AreaChart data={analytics.xpPerDay}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="date"
                  className="text-xs"
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  className="text-xs"
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="xp"
                  stroke="#eab308"
                  fill="#eab308"
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              {t("admin.charts.roleDistribution", "Role Distribution")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} className="h-[300px]">
              <PieChart>
                <Pie
                  data={analytics.roleDistribution}
                  dataKey="count"
                  nameKey="role"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {analytics.roleDistribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ChartContainer>
            <div className="flex flex-wrap gap-3 justify-center mt-2">
              {analytics.roleDistribution.map((r, i) => (
                <span key={r.role} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: COLORS[i % COLORS.length] }}
                  />
                  {r.role} ({r.count})
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Zone Stats and Top Users */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Zone Activity */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-primary" />
              {t("admin.charts.zoneActivity", "Zone Activity")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.zoneStats.slice(0, 5).map((zone, idx) => (
                <div key={zone.zone} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                    />
                    <span className="font-medium">{zone.zone}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-muted-foreground">
                      <Users className="w-3 h-3 inline mr-1" />
                      {zone.members}
                    </span>
                    <span className="text-muted-foreground">
                      <MessageSquare className="w-3 h-3 inline mr-1" />
                      {zone.posts}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Users Leaderboard */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-yellow-500" />
              {t("admin.charts.topAthletes", "Top Athletes")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.topUsers.slice(0, 5).map((user, idx) => (
                <div
                  key={user.name}
                  className="flex items-center justify-between p-2 rounded-lg bg-secondary/50"
                >
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className={
                        idx === 0
                          ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/50"
                          : idx === 1
                          ? "bg-gray-400/20 text-gray-300 border-gray-400/50"
                          : idx === 2
                          ? "bg-orange-500/20 text-orange-400 border-orange-500/50"
                          : "bg-secondary"
                      }
                    >
                      #{idx + 1}
                    </Badge>
                    <span className="font-medium">{user.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-primary/10">
                      {t("zones.lvl")} {user.level}
                    </Badge>
                    <span className="text-sm text-primary font-medium">
                      {user.xp.toLocaleString()} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Guilds */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              {t("admin.charts.topGuilds", "Top Guilds")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.guildStats.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                {t("admin.charts.noGuilds", "No guilds yet")}
              </p>
            ) : (
              <div className="space-y-3">
                {analytics.guildStats.slice(0, 5).map((guild, idx) => (
                  <div
                    key={guild.guild}
                    className="flex items-center justify-between p-2 rounded-lg bg-secondary/50"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="bg-secondary">
                        #{idx + 1}
                      </Badge>
                      <span className="font-medium">{guild.guild}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-muted-foreground">
                        <Users className="w-3 h-3 inline mr-1" />
                        {guild.members}
                      </span>
                      <span className="text-primary font-medium">
                        {guild.xp.toLocaleString()} XP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Analysis */}
      <AIAnalyticsInsights days={timeRange} />
    </div>
  );
};
