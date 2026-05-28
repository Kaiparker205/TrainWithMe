import { useTranslation } from "react-i18next";
import { Progress } from "@/components/ui/progress";
import { calculateLevelProgress, getXPToNextLevel } from "@/hooks/useGamification";
import { Zap } from "lucide-react";

interface XPProgressProps {
  xp: number;
  level: number;
  showDetails?: boolean;
}

export const XPProgress = ({ xp, level, showDetails = true }: XPProgressProps) => {
  const { t } = useTranslation();
  const progress = calculateLevelProgress(xp);
  const toNextLevel = getXPToNextLevel(xp);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-yellow-400" />
          <span className="font-medium">{xp.toLocaleString()} XP</span>
        </div>
        {showDetails && (
          <span className="text-muted-foreground">
            {t("gamification.xpToNextLevel", { xp: toNextLevel, level: level + 1 })}
          </span>
        )}
      </div>
      <Progress value={progress} className="h-2 bg-muted" />
    </div>
  );
};
