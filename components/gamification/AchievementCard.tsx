import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Achievement, RARITY_COLORS, RARITY_GLOW } from "@/hooks/useAchievements";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n/config";

interface AchievementCardProps {
  achievement: Achievement;
  earned?: boolean;
  earnedAt?: string;
  showProgress?: boolean;
  currentProgress?: number;
  requirementLabel?: string;
}

export const AchievementCard = ({
  achievement,
  earned = false,
  earnedAt,
  showProgress = false,
  currentProgress = 0,
  requirementLabel,
}: AchievementCardProps) => {
  const { t } = useTranslation();
  const lang = i18n.language;
  const description =
    lang === "ar" ? (achievement.descriptionAr ?? achievement.description) :
    lang === "fr" ? (achievement.descriptionFr ?? achievement.description) :
    achievement.description;
  const progressPercent = Math.min(100, Math.round((currentProgress / achievement.requirement_value) * 100));

  // Pick an emoji icon based on category / name fallback
  const emoji = achievement.iconUrl || (
    achievement.category === "workout" ? "🏋️" :
    achievement.category === "streak"  ? "🔥" :
    achievement.category === "xp"      ? "⚡" :
    achievement.category === "social"  ? "👥" :
    achievement.category === "coach"   ? "🎓" : "🏆"
  );

  return (
    <Card
      className={cn(
        "relative overflow-hidden transition-all duration-300",
        earned
          ? `border-2 ${RARITY_COLORS[achievement.rarity]} shadow-lg ${RARITY_GLOW[achievement.rarity]}`
          : "border-border opacity-70 hover:opacity-90"
      )}
    >
      {/* Status icon */}
      <div className={cn(
        "absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center",
        earned ? "bg-emerald-500" : "bg-muted"
      )}>
        {earned
          ? <Check className="w-4 h-4 text-white" />
          : <Lock className="w-3 h-3 text-muted-foreground" />}
      </div>

      <CardContent className="pt-4 pb-3">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={cn(
            "text-3xl w-12 h-12 flex items-center justify-center rounded-xl shrink-0",
            earned ? "bg-gradient-to-br from-primary/20 to-primary/5" : "bg-muted grayscale"
          )}>
            {emoji}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h3 className="font-semibold text-sm">{achievement.name}</h3>
              <Badge
                variant="outline"
                className={cn("text-[10px] capitalize px-1.5 py-0 shrink-0", RARITY_COLORS[achievement.rarity])}
              >
                {t(`achievements.rarity.${achievement.rarity}`, achievement.rarity)}
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground line-clamp-2">{description}</p>

            {/* Requirement */}
            <p className="text-xs text-muted-foreground mt-1">
              <span className="font-medium text-foreground">{achievement.requirement_value}</span>{" "}
              {requirementLabel ?? achievement.requirement_type}
            </p>

            {/* XP reward + earned date */}
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-yellow-400 font-medium">+{achievement.xp_reward} XP</span>
              {earned && earnedAt && (
                <span className="text-[10px] text-muted-foreground">
                  {new Date(earnedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            {/* Progress bar for locked achievements */}
            {showProgress && !earned && (
              <div className="mt-2.5">
                <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                  <span>{currentProgress.toLocaleString()} / {achievement.requirement_value.toLocaleString()}</span>
                  <span>{progressPercent}%</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
