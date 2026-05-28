import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Flame, Trophy, Calendar, Zap } from "lucide-react";
import { 
  useWorkoutStreak, 
  useStreakMilestones, 
  getStreakStatus, 
  STREAK_MILESTONES 
} from "@/hooks/useWorkoutStreaks";
import { cn } from "@/lib/utils";

interface StreakDisplayProps {
  compact?: boolean;
}

export const StreakDisplay = ({ compact = false }: StreakDisplayProps) => {
  const { t } = useTranslation();
  const { data: streak } = useWorkoutStreak();
  const { data: achievedMilestones } = useStreakMilestones();
  
  const status = getStreakStatus(streak);
  const currentStreak = streak?.currentStreak || 0;
  const longestStreak = streak?.longestStreak || 0;
  const multiplier = streak?.multiplier || 1;
  const achievedDays = new Set(achievedMilestones?.map(m => m.dayThreshold) || []);

  // Find next milestone
  const nextMilestone = STREAK_MILESTONES.find(m => m.days > currentStreak);
  const progressToNext = nextMilestone 
    ? (currentStreak / nextMilestone.days) * 100 
    : 100;

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/30">
        <div className="relative">
          <Flame className={cn(
            "w-8 h-8",
            status.status === "active" ? "text-orange-500 animate-pulse" : 
            status.status === "pending" ? "text-yellow-500" : "text-muted-foreground"
          )} />
          {currentStreak > 0 && (
            <span className="absolute -top-1 -right-1 text-xs font-bold bg-orange-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
              {currentStreak}
            </span>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm">{currentStreak} {t("dashboard.dayStreak")}</span>
            <Badge variant="outline" className="text-xs">
              <Zap className="w-3 h-3 mr-1 text-yellow-500" />
              {multiplier.toFixed(2)}x XP
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{t(status.messageKey)}</p>
        </div>
      </div>
    );
  }

  return (
    <Card className="bg-card border-border overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-red-500/5 pointer-events-none" />
      <CardHeader className="relative">
        <CardTitle className="font-heading flex items-center gap-2">
          <Flame className={cn(
            "w-6 h-6",
            status.status === "active" ? "text-orange-500 animate-pulse" : "text-muted-foreground"
          )} />
          {t("dashboard.workoutStreak")}
        </CardTitle>
      </CardHeader>
      <CardContent className="relative space-y-6">
        {/* Main Streak Display */}
        <div className="flex items-center justify-between text-center sm:text-left">
          <div className="text-center flex-1">
            <div className="text-5xl font-bold text-orange-500">{currentStreak}</div>
            <div className="text-sm text-muted-foreground">{t("dashboard.dayStreak")}</div>
          </div>
          
          <div className="flex flex-col items-center gap-2 flex-1 mx-4">
            <Badge 
              variant="outline" 
              className={cn(
                "text-sm px-3 py-1",
                status.status === "active" && "border-green-500 text-green-500",
                status.status === "pending" && "border-yellow-500 text-yellow-500",
                status.status === "broken" && "border-red-500 text-red-500"
              )}
            >
              {status.status === "active" ? t("dashboard.streakActive") : 
               status.status === "pending" ? t("dashboard.streakPending") : t("dashboard.streakBroken")}
            </Badge>
            <div className="flex items-center gap-1 text-sm">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span className="font-semibold">{multiplier.toFixed(2)}x</span>
              <span className="text-muted-foreground">{t("dashboard.xpMultiplier")}</span>
            </div>
          </div>
          
          <div className="text-center flex-1">
            <div className="text-3xl font-bold text-muted-foreground">{longestStreak}</div>
            <div className="text-sm text-muted-foreground">{t("dashboard.personalBest")}</div>
          </div>
        </div>

        {/* Progress to Next Milestone */}
        {nextMilestone && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                {t("dashboard.nextMilestone", { name: t(nextMilestone.nameKey) })}
              </span>
              <span className="font-medium">{currentStreak}/{nextMilestone.days} {t("dashboard.sessions")}</span>
            </div>
            <Progress value={progressToNext} className="h-2" />
            <p className="text-xs text-muted-foreground text-center">
              {t("dashboard.daysToEarn", { days: nextMilestone.days - currentStreak, bonus: nextMilestone.xpBonus })}
            </p>
          </div>
        )}

        {/* Milestone Badges */}
        <div>
          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-500" />
            {t("dashboard.streakMilestones")}
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STREAK_MILESTONES.map((milestone) => {
              const isAchieved = achievedDays.has(milestone.days);
              const isNext = milestone === nextMilestone;
              
              return (
                <div 
                  key={milestone.days}
                  className={cn(
                    "p-3 rounded-lg text-center transition-all",
                    isAchieved 
                      ? "bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-500/30" 
                      : isNext 
                        ? "bg-muted/50 border border-primary/30"
                        : "bg-muted/30 opacity-50"
                  )}
                >
                  <div className="text-2xl mb-1">
                    {isAchieved ? milestone.icon : "🔒"}
                  </div>
                  <div className="text-xs font-medium truncate">{t(milestone.nameKey)}</div>
                  <div className="text-xs text-muted-foreground">{milestone.days} {t("dashboard.sessions")}</div>
                  {isAchieved && (
                    <Badge variant="secondary" className="text-xs mt-1">
                      +{milestone.xpBonus} XP
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Status Message */}
        <div className="text-center p-3 rounded-lg bg-muted/50">
          <Calendar className="w-5 h-5 mx-auto mb-1 text-primary" />
          <p className="text-sm">{t(status.messageKey)}</p>
        </div>
      </CardContent>
    </Card>
  );
};
