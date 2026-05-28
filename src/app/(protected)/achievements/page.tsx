"use client";

import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { AchievementsDisplay } from "@/components/gamification/AchievementsDisplay";
import { Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AIAchievementForecast } from "@/components/gamification/AIAchievementForecast";

const Achievements = () => {
  const { t } = useTranslation();
  return (
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-yellow-500 to-amber-600 flex items-center justify-center">
            <Trophy className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("achievements.title")}</h1>
            <p className="text-muted-foreground">
              {t("achievements.subtitle")}
            </p>
          </div>
        </div>

        <AIAchievementForecast progressData={{ currentTrophies: 5 }} />

        <AchievementsDisplay />
      </div>
  );
};

export default Achievements;
