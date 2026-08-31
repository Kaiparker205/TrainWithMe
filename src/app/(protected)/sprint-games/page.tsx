"use client";

import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useUserXP } from "@/hooks/useGamification";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReactionSprint } from "@/components/sprint-games/ReactionSprint";
import { CardioTap } from "@/components/sprint-games/CardioTap";
import { FitQuiz } from "@/components/sprint-games/FitQuiz";
import { Trophy, Zap, Activity, HelpCircle, Star, Sparkles, ShieldAlert } from "lucide-react";

type GameType = "reaction" | "cardiotap" | "fitquiz" | null;

const SprintGamesArena = () => {
  const { t } = useTranslation();
  const { data: userXp, refetch: refetchUserXp } = useUserXP();
  const [activeGame, setActiveGame] = useState<GameType>(null);

  // Local storage high scores
  const [scores, setScores] = useState({
    reaction: 0,
    cardiotap: null as number | null,
    fitquiz: 0,
  });

  // Load scores whenever we return to the arena menu
  useEffect(() => {
    if (activeGame === null) {
      const reactionHighScore = localStorage.getItem("sprint_games_reaction_highscore");
      const cardiotapHighScore = localStorage.getItem("sprint_games_cardiotap_highscore");
      const fitquizHighScore = localStorage.getItem("sprint_games_fitquiz_highscore");

      setScores({
        reaction: reactionHighScore ? parseInt(reactionHighScore) : 0,
        cardiotap: cardiotapHighScore ? parseFloat(cardiotapHighScore) : null,
        fitquiz: fitquizHighScore ? parseInt(fitquizHighScore) : 0,
      });

      // Refetch XP data from backend to sync
      refetchUserXp();
    }
  }, [activeGame]);

  if (activeGame === "reaction") {
    return <ReactionSprint onBack={() => setActiveGame(null)} />;
  }

  if (activeGame === "cardiotap") {
    return <CardioTap onBack={() => setActiveGame(null)} />;
  }

  if (activeGame === "fitquiz") {
    return <FitQuiz onBack={() => setActiveGame(null)} />;
  }

  return (
    <div className="space-y-8 animate-fade-in-down">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold flex items-center gap-3">
            <Trophy className="w-8 h-8 text-primary" />
            {t("sprintGames.title", "Sprint Games Arena")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("sprintGames.subtitle", "Train your reflexes, speed, and knowledge to earn XP!")}
          </p>
        </div>
        
        {/* User stats widget */}
        {userXp && (
          <div className="bg-secondary/40 border border-border px-5 py-3 rounded-2xl flex items-center gap-4 w-fit">
            <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-lg">
              {userXp.level}
            </div>
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider block font-semibold">
                Level {userXp.level} Athlete
              </span>
              <span className="font-bold text-foreground text-sm flex items-center gap-1">
                <Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                {userXp.xp} XP ({userXp.rank})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Stats Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-yellow-500/5 to-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center text-yellow-500">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-bold font-mono">{scores.reaction} hits</p>
                <p className="text-sm text-muted-foreground">Reaction Record</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-500/5 to-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center text-red-500">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-bold font-mono">
                  {scores.cardiotap !== null ? `${scores.cardiotap}s` : "--"}
                </p>
                <p className="text-sm text-muted-foreground">100m Tap Best Time</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/5 to-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-500">
                <HelpCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-bold font-mono">{scores.fitquiz} / 5</p>
                <p className="text-sm text-muted-foreground">Fit Quiz High Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Game Selection Section */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          Select a Game to Start
        </h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Reaction Game Card */}
          <Card className="border-border hover:border-yellow-500/30 bg-gradient-to-b from-card to-background transition-all duration-300 hover:shadow-lg hover:shadow-yellow-500/5 group flex flex-col justify-between h-full">
            <CardHeader className="space-y-1">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center text-yellow-500 mb-3 group-hover:scale-110 transition-transform">
                <Zap className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">{t("sprintGames.game1Title", "Reaction Sprint")}</CardTitle>
              <CardDescription className="text-sm min-h-[40px] leading-relaxed">
                {t("sprintGames.game1Desc", "Tap the neon glowing targets as fast as you can. Test your hand-eye coordination.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-4 flex flex-col justify-end">
              <div className="text-xs text-yellow-500/80 font-bold bg-yellow-500/10 py-1.5 px-3 rounded-lg w-fit flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 fill-yellow-500" />
                {t("sprintGames.earnXp", { amount: 25 }, "Earn up to 25 XP")}
              </div>
              <Button onClick={() => setActiveGame("reaction")} className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold rounded-xl py-5">
                {t("sprintGames.play", "Play Game")}
              </Button>
            </CardContent>
          </Card>

          {/* Cardio Tap Game Card */}
          <Card className="border-border hover:border-red-500/30 bg-gradient-to-b from-card to-background transition-all duration-300 hover:shadow-lg hover:shadow-red-500/5 group flex flex-col justify-between h-full">
            <CardHeader className="space-y-1">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center text-red-500 mb-3 group-hover:scale-110 transition-transform">
                <Activity className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">{t("sprintGames.game2Title", "Cardio Tap Sprint")}</CardTitle>
              <CardDescription className="text-sm min-h-[40px] leading-relaxed">
                {t("sprintGames.game2Desc", "Alternate tapping keys to sprint. Mimics physical sprint training and cadence.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-4 flex flex-col justify-end">
              <div className="text-xs text-red-500/80 font-bold bg-red-500/10 py-1.5 px-3 rounded-lg w-fit flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                {t("sprintGames.earnXp", { amount: 25 }, "Earn up to 25 XP")}
              </div>
              <Button onClick={() => setActiveGame("cardiotap")} className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl py-5">
                {t("sprintGames.play", "Play Game")}
              </Button>
            </CardContent>
          </Card>

          {/* Fit Quiz Game Card */}
          <Card className="border-border hover:border-blue-500/30 bg-gradient-to-b from-card to-background transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/5 group flex flex-col justify-between h-full">
            <CardHeader className="space-y-1">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-500 mb-3 group-hover:scale-110 transition-transform">
                <HelpCircle className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">{t("sprintGames.game3Title", "Fit Quiz Sprint")}</CardTitle>
              <CardDescription className="text-sm min-h-[40px] leading-relaxed">
                {t("sprintGames.game3Desc", "Answer rapid-fire health, nutrition, and fitness questions under pressure.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-4 flex flex-col justify-end">
              <div className="text-xs text-blue-500/80 font-bold bg-blue-500/10 py-1.5 px-3 rounded-lg w-fit flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 fill-blue-500 text-blue-500" />
                {t("sprintGames.earnXp", { amount: 25 }, "Earn up to 25 XP")}
              </div>
              <Button onClick={() => setActiveGame("fitquiz")} className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl py-5">
                {t("sprintGames.play", "Play Game")}
              </Button>
            </CardContent>
          </Card>

        </div>
      </div>
      
      {/* Visual styling animation */}
      <style jsx global>{`
        @keyframes fadeInDown {
          from { opacity: 0; transform: translateY(-12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-down {
          animation: fadeInDown 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default SprintGamesArena;
