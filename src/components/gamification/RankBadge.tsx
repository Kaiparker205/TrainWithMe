import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const rankColors: Record<string, { bg: string; text: string; glow: string }> = {
  Bronze: { bg: "bg-amber-900/30", text: "text-amber-400", glow: "shadow-amber-500/20" },
  Silver: { bg: "bg-slate-400/20", text: "text-slate-300", glow: "shadow-slate-400/20" },
  Gold: { bg: "bg-yellow-500/20", text: "text-yellow-400", glow: "shadow-yellow-500/30" },
  Platinum: { bg: "bg-cyan-400/20", text: "text-cyan-300", glow: "shadow-cyan-400/30" },
  Diamond: { bg: "bg-blue-400/20", text: "text-blue-300", glow: "shadow-blue-400/40" },
  Champion: { bg: "bg-primary/20", text: "text-primary", glow: "shadow-primary/40" },
};

interface RankBadgeProps {
  rank: string;
  level?: number;
  size?: "sm" | "md" | "lg";
  showLevel?: boolean;
}

export const RankBadge = ({ rank, level, size = "md", showLevel = true }: RankBadgeProps) => {
  const { t } = useTranslation();
  const colors = rankColors[rank] || rankColors.Bronze;
  
  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-12 h-12 text-sm",
    lg: "w-20 h-20 text-lg",
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={cn(
          "relative rounded-full flex items-center justify-center font-bold",
          "border-2 shadow-lg transition-all duration-300 hover:scale-110",
          sizeClasses[size],
          colors.bg,
          colors.text,
          colors.glow
        )}
        style={{ borderColor: "currentColor" }}
      >
        {/* 3D effect layers */}
        <div className="absolute inset-1 rounded-full bg-gradient-to-b from-white/10 to-transparent" />
        <div className="absolute inset-0 rounded-full bg-gradient-to-t from-black/20 to-transparent" />
        
        {/* Inner icon/symbol */}
        <span className="relative z-10 font-heading">
          {rank === "Champion" ? "👑" : rank.charAt(0)}
        </span>
      </div>
      
      {showLevel && level !== undefined && (
        <span className={cn("font-medium", colors.text, size === "sm" ? "text-xs" : "text-sm")}>
          {t("gamification.lvl")} {level}
        </span>
      )}
      
      <span className={cn("text-muted-foreground", size === "sm" ? "text-xs" : "text-xs")}>
        {t(`gamification.rank${rank}`)}
      </span>
    </div>
  );
};
