import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Trophy, Dumbbell, Flame, Zap, Users, GraduationCap, Loader2, Info,
} from "lucide-react";
import {
  useAchievements, useUserAchievements, useCheckAndAwardAchievements, useAchievementProgress,
} from "@/hooks/useAchievements";
import { AchievementCard } from "./AchievementCard";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CATEGORY_ICONS: Record<string, any> = {
  workout: Dumbbell,
  streak:  Flame,
  xp:      Zap,
  coach:   GraduationCap,
  social:  Users,
};

// Requirement type → translation key
const REQ_KEY: Record<string, string> = {
  workouts_logged: "achievements.req.workoutsLogged",
  streak_days:     "achievements.req.streakDays",
  xp_earned:       "achievements.req.xpEarned",
  guilds_joined:   "achievements.req.guildsJoined",
  events_created:  "achievements.req.eventsCreated",
};

// ─── XP Sources table ────────────────────────────────────────────────────────

const XP_SOURCES = [
  { actionKey: "achievements.xpsrc.dailyLogin",       xp: "+10 XP",        noteKey: "achievements.xpsrc.noteOncePerDay" },
  { actionKey: "achievements.xpsrc.logWorkout",       xp: "+20 XP",        noteKey: "achievements.xpsrc.noteStreakMultiplier" },
  { actionKey: "achievements.xpsrc.logProgress",      xp: "+20 XP",        noteKey: "achievements.xpsrc.noteStreakMultiplier" },
  { actionKey: "achievements.xpsrc.streak3",          xp: "+50 XP",        noteKey: "achievements.xpsrc.noteMilestone" },
  { actionKey: "achievements.xpsrc.streak7",          xp: "+100 XP",       noteKey: "achievements.xpsrc.noteMilestone" },
  { actionKey: "achievements.xpsrc.streak14",         xp: "+200 XP",       noteKey: "achievements.xpsrc.noteMilestone" },
  { actionKey: "achievements.xpsrc.streak30",         xp: "+500 XP",       noteKey: "achievements.xpsrc.noteMilestone" },
  { actionKey: "achievements.xpsrc.streak60",         xp: "+1,000 XP",     noteKey: "achievements.xpsrc.noteMilestone" },
  { actionKey: "achievements.xpsrc.streak100",        xp: "+2,000 XP",     noteKey: "achievements.xpsrc.noteMilestone" },
  { actionKey: "achievements.xpsrc.streak365",        xp: "+10,000 XP",    noteKey: "achievements.xpsrc.noteMilestone" },
  { actionKey: "achievements.xpsrc.unlockAchievement",xp: "+50–2,500 XP",  noteKey: "achievements.xpsrc.noteVariesByRarity" },
  { actionKey: "achievements.xpsrc.streakMultiplier", xp: "+0.1×",         noteKey: "achievements.xpsrc.notePerWeek" },
];

// ─── Component ────────────────────────────────────────────────────────────────

export const AchievementsDisplay = () => {
  const { t } = useTranslation();
  const { data: achievements, isLoading: achievementsLoading } = useAchievements();
  const { data: userAchievements, isLoading: userAchievementsLoading } = useUserAchievements();
  const { data: progress = {} } = useAchievementProgress();
  const checkAchievements = useCheckAndAwardAchievements();
  const { toast } = useToast();

  useEffect(() => {
    checkAchievements.mutate(undefined, {
      onSuccess: (newAchievements) => {
        if (newAchievements?.length > 0) {
          newAchievements.forEach((a) => {
            toast({ title: t("achievements.unlocked"), description: `${a.name} — +${a.xp_reward} XP` });
          });
        }
      },
    });
  }, []);

  const earnedIds  = new Set(userAchievements?.map((ua) => ua.achievementId) || []);
  const earnedMap  = new Map(userAchievements?.map((ua) => [ua.achievementId, ua.achieved_at]) || []);
  const categories = [...new Set(achievements?.map((a) => a.category) || [])];

  const totalAchievements = achievements?.length || 0;
  const earnedCount       = earnedIds.size;
  const totalXPEarned     = userAchievements?.reduce((s, ua) => s + (ua.achievement?.xp_reward ?? 0), 0) || 0;

  if (achievementsLoading || userAchievementsLoading) {
    return (
      <Card>
        <CardContent className="py-12 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-yellow-500/20 to-yellow-500/5 border-yellow-500/30">
          <CardContent className="pt-4 pb-3 text-center">
            <Trophy className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
            <div className="text-2xl font-bold">{earnedCount} / {totalAchievements}</div>
            <div className="text-xs text-muted-foreground">{t("achievements.earned", "Achievements Earned")}</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-primary/20 to-primary/5 border-primary/30">
          <CardContent className="pt-4 pb-3 text-center">
            <Zap className="w-8 h-8 text-primary mx-auto mb-2" />
            <div className="text-2xl font-bold">{totalXPEarned.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">{t("achievements.xpEarned", "XP from Achievements")}</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-purple-500/20 to-purple-500/5 border-purple-500/30">
          <CardContent className="pt-4 pb-3 text-center">
            <div className="text-3xl mb-2">
              {earnedCount >= 15 ? "👑" : earnedCount >= 10 ? "🏆" : earnedCount >= 5 ? "🥇" : "🌟"}
            </div>
            <div className="text-2xl font-bold capitalize">
              {earnedCount >= 15 ? t("achievements.rankName.master") : earnedCount >= 10 ? t("achievements.rankName.champion") : earnedCount >= 5 ? t("achievements.rankName.risingStar") : t("achievements.rankName.beginner")}
            </div>
            <div className="text-xs text-muted-foreground">{t("achievements.rank", "Hunter Rank")}</div>
          </CardContent>
        </Card>
      </div>

      {/* Achievements by category */}
      <Card className="bg-card border-border shadow-premium">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            {t("achievements.all", "All Achievements")}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <Tabs defaultValue={categories[0]} className="space-y-4">
            <TabsList className="flex-wrap h-auto gap-1 bg-secondary/50 p-1 rounded-xl">
              {categories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat] || Trophy;
                const all     = achievements?.filter((a) => a.category === cat) || [];
                const earned  = all.filter((a) => earnedIds.has(a.id)).length;
                return (
                  <TabsTrigger key={cat} value={cat} className="capitalize rounded-lg">
                    <Icon className="w-4 h-4 mr-1.5" />
                    {t(`achievements.category.${cat}`, cat)}
                    <span className="ml-1.5 text-xs opacity-60">({earned}/{all.length})</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {categories.map((cat) => (
              <TabsContent key={cat} value={cat}>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {achievements
                    ?.filter((a) => a.category === cat)
                    .sort((a, b) => {
                      const aEarned = earnedIds.has(a.id) ? 0 : 1;
                      const bEarned = earnedIds.has(b.id) ? 0 : 1;
                      if (aEarned !== bEarned) return aEarned - bEarned;
                      const r = { common: 0, rare: 1, epic: 2, legendary: 3 };
                      return (r[a.rarity as keyof typeof r] ?? 0) - (r[b.rarity as keyof typeof r] ?? 0);
                    })
                    .map((achievement) => {
                      const isEarned = earnedIds.has(achievement.id);
                      const current  = progress[achievement.requirement_type] ?? 0;
                      return (
                        <AchievementCard
                          key={achievement.id}
                          achievement={achievement}
                          earned={isEarned}
                          earnedAt={earnedMap.get(achievement.id)}
                          showProgress={!isEarned}
                          currentProgress={current}
                          requirementLabel={t(REQ_KEY[achievement.requirement_type] ?? achievement.requirement_type, achievement.requirement_type)}
                        />
                      );
                    })}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* XP Sources table */}
      <Card className="bg-card border-border shadow-premium">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            {t("achievements.howToEarnXp")}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">{t("achievements.tableAction")}</th>
                  <th className="text-right py-2 pr-4 font-medium text-muted-foreground">{t("achievements.tableXp")}</th>
                  <th className="text-right py-2 font-medium text-muted-foreground">{t("achievements.tableNote")}</th>
                </tr>
              </thead>
              <tbody>
                {XP_SOURCES.map((row, i) => (
                  <tr key={i} className="border-b border-border/50 last:border-0 hover:bg-secondary/20 transition-colors">
                    <td className="py-2.5 pr-4 font-medium">{t(row.actionKey)}</td>
                    <td className="py-2.5 pr-4 text-right">
                      <Badge variant="secondary" className="text-xs font-mono text-primary bg-primary/10">
                        {row.xp}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right text-xs text-muted-foreground">{t(row.noteKey)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
            <Info className="w-3 h-3 shrink-0" />
            {t("achievements.streakMultiplierNote")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
