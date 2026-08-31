"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useProgress } from "@/hooks/useProgress";
import { useUserXP, useXPTransactions } from "@/hooks/useGamification";
import { useUserGuild } from "@/hooks/useGuilds";
import { useWorkoutStreak } from "@/hooks/useWorkoutStreaks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Users, Calendar, Dumbbell, Plus, Brain, Shield, Zap, Target, ChevronRight, Loader2, Flame, Trophy, Medal, HelpCircle } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { RankBadge } from "@/components/gamification/RankBadge";
import { XPProgress } from "@/components/gamification/XPProgress";
import { StreakDisplay } from "@/components/gamification/StreakDisplay";
import { SubscriptionCard } from "@/components/subscription/SubscriptionCard";
import { formatDistanceToNow } from "date-fns";
import { useTranslation } from "react-i18next";
import { AIDashboardMotivation } from "@/components/dashboard/AIDashboardMotivation";
import { AIDashboardDirective } from "@/components/dashboard/AIDashboardDirective";
import { useEffect, useRef } from "react";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

// Lazy load 3D model for performance and disable SSR to avoid ReactCurrentOwner errors
const Rank3DModel = dynamic(() => import("@/components/gamification/Rank3DModel"), { 
  ssr: false,
  loading: () => (
    <div className="w-[150px] h-[150px] flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  )
});

const Dashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: progress } = useProgress();
  const { data: userXP } = useUserXP();
  const { data: xpTransactions } = useXPTransactions();
  const { data: userGuild } = useUserGuild();
  const { data: streak } = useWorkoutStreak();
  const driverRef = useRef<any>(null);
  const hasSeenTour = useRef(false);

  const startTour = () => {
    if (driverRef.current) {
      driverRef.current.drive();
    } else {
      const driverObj = driver({
        showProgress: true,
        steps: [
          {
            element: '#xp-progress',
            popover: {
              title: t('dashboard.tour.xpProgressTitle', 'XP Progress'),
              description: t('dashboard.tour.xpProgressDesc', 'Track your experience points and see how much XP you need to reach the next level.'),
            },
          },
          {
            element: '#stats-grid',
            popover: {
              title: t('dashboard.tour.statsTitle', 'Your Stats'),
              description: t('dashboard.tour.statsDesc', 'View your daily streak, total XP, current level, and weekly workout count.'),
            },
          },
          {
            element: '#workout-streak',
            popover: {
              title: t('dashboard.tour.streakTitle', 'Workout Streak'),
              description: t('dashboard.tour.streakDesc', 'Track your workout streak and earn XP multipliers for consistent training.'),
            },
          },
          {
            element: '#weekly-performance',
            popover: {
              title: t('dashboard.tour.weeklyTitle', 'Weekly Performance'),
              description: t('dashboard.tour.weeklyDesc', 'View your weekly workout progress, trends, and consistency score.'),
            },
          },
          {
            element: '#quick-actions',
            popover: {
              title: t('dashboard.tour.actionsTitle', 'Quick Actions'),
              description: t('dashboard.tour.actionsDesc', 'Access AI Coach, Guilds, Leaderboards, Achievements, and Training Map from here.'),
            },
          },
          {
            element: '#ai-coach-btn',
            popover: {
              title: t('dashboard.tour.aiCoachTitle', 'AI Coach'),
              description: t('dashboard.tour.aiCoachDesc', 'Get personalized workout advice and motivation from your AI fitness coach.'),
            },
          },
          {
            element: '#log-progress-btn',
            popover: {
              title: t('dashboard.tour.logProgressTitle', 'Log Progress'),
              description: t('dashboard.tour.logProgressDesc', 'Record your workouts and track your fitness journey.'),
            },
          },
        ],
        onCloseClick: () => {
          localStorage.setItem('drivejs_dashboard_tour_seen', 'true');
        },
        onDestroyed: () => {
          localStorage.setItem('drivejs_dashboard_tour_seen', 'true');
        },
      });

      driverRef.current = driverObj;
      driverObj.drive();
    }
  };

  useEffect(() => {
    const tourEnabled = localStorage.getItem('drivejs_dashboard_tour_enabled') !== 'false';
    const hasSeenDashboardTour = localStorage.getItem('drivejs_dashboard_tour_seen');

    if (tourEnabled && !hasSeenDashboardTour && !hasSeenTour.current) {
      hasSeenTour.current = true;
      startTour();
    }
  }, [t]);

  const workoutsThisWeek = progress?.filter(p => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return new Date(p.recordedAt) > weekAgo;
  }).length || 0;

  const currentStreak = streak?.currentStreak || 0;
  const multiplier = streak?.multiplier || 1;

  const stats = [
    {
      title: t("dashboard.dayStreak"),
      value: currentStreak,
      icon: Flame,
      color: "text-orange-500",
      bgColor: "bg-orange-500/20",
      extra: `${multiplier.toFixed(2)}x XP`,
    },
    {
      title: t("dashboard.totalXp"),
      value: userXP?.xp?.toLocaleString() || "0",
      icon: Zap,
      color: "text-yellow-400",
      bgColor: "bg-yellow-400/20",
    },
    {
      title: t("dashboard.currentLevel"),
      value: userXP?.level || 1,
      icon: Target,
      color: "text-cyan-400",
      bgColor: "bg-cyan-400/20",
    },
    {
      title: t("dashboard.workoutsThisWeek"),
      value: workoutsThisWeek,
      icon: Dumbbell,
      color: "text-primary",
      bgColor: "bg-primary/20",
    },
  ];

  // Calculate weekly progress trend
  const lastWeekProgress = progress?.filter(p => {
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const date = new Date(p.recordedAt);
    return date > twoWeeksAgo && date <= weekAgo;
  }).length || 0;

  const weeklyTrend = lastWeekProgress > 0 
    ? Math.round(((workoutsThisWeek - lastWeekProgress) / lastWeekProgress) * 100) 
    : workoutsThisWeek > 0 ? 100 : 0;

  return (
      <div className="space-y-8">
        {/* Welcome Header with Rank */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="hidden md:block">
              <Rank3DModel rank={userXP?.rank || "Bronze"} size="md" />
            </div>
            <div className="md:hidden">
              <RankBadge 
                rank={userXP?.rank || "Bronze"} 
                level={userXP?.level || 1} 
                size="lg" 
              />
            </div>
            <div>
              <h1 className="text-3xl font-heading font-bold">
                {t("dashboard.welcomeMsg", { name: profile?.name || user?.email?.split("@")[0] })}
              </h1>
              <p className="text-muted-foreground mt-1">
                {t("dashboard.welcomeSubMsg")}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <RankBadge 
                  rank={userXP?.rank || "Bronze"} 
                  level={userXP?.level || 1} 
                  size="sm"
                  showLevel
                />
                <span className="text-sm text-muted-foreground">
                  {t("dashboard.rank", { rank: userXP?.rank || "Bronze" })}
                </span>
              </div>
              <div className="mt-3 max-w-xs" id="xp-progress">
                <XPProgress xp={userXP?.xp || 0} level={userXP?.level || 1} />
              </div>
              <div className="mt-4">
                <AIDashboardDirective userData={{
                  time: new Date().getHours(),
                  streak: currentStreak,
                  workoutsThisWeek
                }} />
              </div>
            </div>
          </div>
          <div className="flex gap-2 items-start">
            <Button
              variant="outline"
              size="sm"
              onClick={startTour}
              className="self-start"
            >
              <HelpCircle className="w-4 h-4 mr-2" />
              {t('dashboard.startTour', 'Start Tour')}
            </Button>
            <Link href="/ai-coach">
              <Button variant="outline" id="ai-coach-btn">
                <Brain className="w-4 h-4 mr-2" />
                {t("nav.aiCoach")}
              </Button>
            </Link>
            <Link href="/progress">
              <Button className="bg-primary hover:bg-primary/90" id="log-progress-btn">
                <Plus className="w-4 h-4 mr-2" />
                {t("dashboard.logProgress")}
              </Button>
            </Link>
          </div>
        </div>

        {/* AI Motivation Sparkle */}
        <AIDashboardMotivation userStats={{
          xp: userXP?.xp || 0,
          level: userXP?.level || 1,
          streak: currentStreak,
          name: profile?.name || "Athlete"
        }} />

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="stats-grid">
          {stats.map((stat) => (
            <Card key={stat.title} className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`w-8 h-8 rounded-lg ${stat.bgColor} flex items-center justify-center`}>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
                {(stat as any).extra && (
                  <p className="text-xs text-muted-foreground mt-1">{(stat as any).extra}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Subscription and Streak Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="workout-streak">
          <div className="lg:col-span-2">
            <StreakDisplay />
          </div>
          <SubscriptionCard />
        </div>

        {/* Analytics Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Weekly Performance */}
          <Card className="bg-card border-border lg:col-span-2" id="weekly-performance">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                {t("dashboard.weeklyPerformance")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("dashboard.workoutGoal")}</span>
                <span className="font-medium">{workoutsThisWeek} / 5 {t("dashboard.sessions")}</span>
              </div>
              <Progress value={(workoutsThisWeek / 5) * 100} className="h-3" />
              
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="p-4 rounded-lg bg-muted/50">
                  <div className="text-sm text-muted-foreground">{t("dashboard.weeklyTrend")}</div>
                  <div className={`text-2xl font-bold flex items-center gap-1 ${weeklyTrend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {weeklyTrend >= 0 ? '+' : ''}{weeklyTrend}%
                    <TrendingUp className={`w-4 h-4 ${weeklyTrend < 0 ? 'rotate-180' : ''}`} />
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <div className="text-sm text-muted-foreground">{t("dashboard.consistencyScore")}</div>
                  <div className="text-2xl font-bold text-primary">
                    {Math.min(100, workoutsThisWeek * 20)}%
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent XP Activity */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />
                {t("dashboard.recentXp")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {xpTransactions?.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {t("dashboard.startTrainingEarnXp")}
                </p>
              ) : (
                <div className="space-y-3">
                  {xpTransactions?.slice(0, 5).map((tx: any) => (
                    <div key={tx.id} className="flex items-center justify-between text-sm">
                      <div className="flex-1 truncate">
                        <span className="text-muted-foreground">{tx.reason}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-yellow-400">+{tx.amount}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4" id="quick-actions">
          <Link href="/ai-coach" className="block">
            <Card className="bg-gradient-to-br from-primary/20 to-primary/5 border-primary/30 card-hover h-full">
              <CardContent className="pt-6">
                <Brain className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-heading font-semibold">{t("nav.aiCoach")}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("dashboard.aiCoachDesc")}
                </p>
                <ChevronRight className="w-5 h-5 mt-3 text-primary" />
              </CardContent>
            </Card>
          </Link>

          <Link href="/guilds" className="block">
            <Card className="bg-gradient-to-br from-purple-500/20 to-purple-500/5 border-purple-500/30 card-hover h-full">
              <CardContent className="pt-6">
                <Shield className="w-8 h-8 text-purple-400 mb-3" />
                <h3 className="font-heading font-semibold">
                  {userGuild ? t("dashboard.yourGuild") : t("dashboard.joinGuild")}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {userGuild ? userGuild.guilds?.name : t("dashboard.teamUp")}
                </p>
                <ChevronRight className="w-5 h-5 mt-3 text-purple-400" />
              </CardContent>
            </Card>
          </Link>

          <Link href="/leaderboards" className="block">
            <Card className="bg-gradient-to-br from-yellow-500/20 to-yellow-500/5 border-yellow-500/30 card-hover h-full">
              <CardContent className="pt-6">
                <Trophy className="w-8 h-8 text-yellow-400 mb-3" />
                <h3 className="font-heading font-semibold">{t("nav.leaderboards")}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("dashboard.leaderboardsDesc")}
                </p>
                <ChevronRight className="w-5 h-5 mt-3 text-yellow-400" />
              </CardContent>
            </Card>
          </Link>

          <Link href="/achievements" className="block">
            <Card className="bg-gradient-to-br from-amber-500/20 to-amber-500/5 border-amber-500/30 card-hover h-full">
              <CardContent className="pt-6">
                <Medal className="w-8 h-8 text-amber-400 mb-3" />
                <h3 className="font-heading font-semibold">{t("nav.achievements")}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("dashboard.achievementsDesc")}
                </p>
                <ChevronRight className="w-5 h-5 mt-3 text-amber-400" />
              </CardContent>
            </Card>
          </Link>

          <Link href="/map" className="block">
            <Card className="bg-gradient-to-br from-cyan-500/20 to-cyan-500/5 border-cyan-500/30 card-hover h-full">
              <CardContent className="pt-6">
                <Calendar className="w-8 h-8 text-cyan-400 mb-3" />
                <h3 className="font-heading font-semibold">{t("dashboard.trainingMap")}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("dashboard.findGyms")}
                </p>
                <ChevronRight className="w-5 h-5 mt-3 text-cyan-400" />
              </CardContent>
            </Card>
          </Link>
        </div>
      </div> );
};

export default Dashboard;
