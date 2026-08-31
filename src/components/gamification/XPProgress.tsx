import { useTranslation } from "react-i18next";
import { Progress } from "@/components/ui/progress";
import { calculateLevelProgress, getXPToNextLevel } from "@/hooks/useGamification";
import { Zap, Info } from "lucide-react";
import { useState } from "react";

interface XPProgressProps {
  xp: number;
  level: number;
  showDetails?: boolean;
}

export const XPProgress = ({ xp, level, showDetails = true }: XPProgressProps) => {
  const { t } = useTranslation();
  const progress = calculateLevelProgress(xp);
  const toNextLevel = getXPToNextLevel(xp);
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="space-y-2 relative">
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
      <div 
        className="relative"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <Progress value={progress} className="h-2 bg-muted cursor-help" />
        {showTooltip && (
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-popover text-popover-foreground text-xs rounded-md shadow-lg border border-border whitespace-nowrap z-50">
            <div className="font-semibold mb-1">{t("gamification.xpNeeded", "XP Needed")}</div>
            <div className="text-muted-foreground">{toNextLevel.toLocaleString()} XP to reach Level {level + 1}</div>
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-popover border-r border-b border-border"></div>
          </div>
        )}
      </div>
    </div>
  );
};
