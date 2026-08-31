"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAddXP } from "@/hooks/useGamification";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Timer, Trophy, Zap, RefreshCw, ChevronLeft, Star } from "lucide-react";
import { toast } from "sonner";

interface FloatingXp {
  id: number;
  x: number;
  y: number;
  amount: number;
}

export const ReactionSprint = ({ onBack }: { onBack: () => void }) => {
  const { t } = useTranslation();
  const addXp = useAddXP();

  // Game States
  const [gameState, setGameState] = useState<"idle" | "countdown" | "playing" | "finished">("idle");
  const [countdown, setCountdown] = useState(3);
  const [timeLeft, setTimeLeft] = useState(15);
  const [score, setScore] = useState(0);
  const [activeTarget, setActiveTarget] = useState<number | null>(null);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [highScore, setHighScore] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [floatingXps, setFloatingXps] = useState<FloatingXp[]>([]);

  // Refs
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const targetSpawnTimeRef = useRef<number>(0);
  const nextXpId = useRef(0);

  // Load High Score
  useEffect(() => {
    const saved = localStorage.getItem("sprint_games_reaction_highscore");
    if (saved) {
      setHighScore(parseInt(saved));
    }
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Countdown effect
  useEffect(() => {
    if (gameState !== "countdown") return;

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      startGamePlay();
    }
  }, [gameState, countdown]);

  // Game timer effect
  useEffect(() => {
    if (gameState !== "playing") return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState]);

  const startCountdown = () => {
    setCountdown(3);
    setScore(0);
    setTimeLeft(15);
    setReactionTimes([]);
    setFloatingXps([]);
    setGameState("countdown");
  };

  const startGamePlay = () => {
    setGameState("playing");
    spawnTarget(null);
  };

  const spawnTarget = (currentActive: number | null) => {
    let nextIndex;
    do {
      nextIndex = Math.floor(Math.random() * 9);
    } while (nextIndex === currentActive);

    setActiveTarget(nextIndex);
    targetSpawnTimeRef.current = Date.now();
  };

  const handleTargetClick = (index: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (gameState !== "playing") return;

    if (index === activeTarget) {
      const clickTime = Date.now();
      const reactionTime = clickTime - targetSpawnTimeRef.current;
      setReactionTimes((prev) => [...prev, reactionTime]);

      setScore((prev) => prev + 1);

      // Create a floating +XP feedback at mouse coordinates
      const rect = e.currentTarget.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      const relativeY = e.clientY - rect.top;
      
      const newFloatingXp: FloatingXp = {
        id: nextXpId.current++,
        x: relativeX,
        y: relativeY,
        amount: 1,
      };
      setFloatingXps((prev) => [...prev, newFloatingXp]);
      setTimeout(() => {
        setFloatingXps((prev) => prev.filter((item) => item.id !== newFloatingXp.id));
      }, 800);

      spawnTarget(index);
    } else {
      // Miss penalty: flash background or shake
      // We can also subtract a bit of score or just show feedback
      toast.error("Miss!", { duration: 600 });
    }
  };

  const endGame = () => {
    setGameState("finished");
    setActiveTarget(null);

    // Calculate XP: 1 XP per point, capped at 25 XP
    const earned = Math.min(score, 25);
    setXpEarned(earned);

    if (earned > 0) {
      addXp.mutate(
        { amount: earned, reason: `Sprint Game: Reaction Sprint (Score: ${score})` },
        {
          onSuccess: () => {
            toast.success(`Awarded +${earned} XP!`);
          },
          onError: () => {
            toast.error("Failed to update XP");
          },
        }
      );
    }

    // Save High Score
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem("sprint_games_reaction_highscore", score.toString());
      toast.success("New High Score!", { icon: "🏆" });
    }
  };

  const avgReactionTime = reactionTimes.length > 0
    ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="text-muted-foreground hover:text-foreground">
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-500 animate-pulse" />
            {t("sprintGames.game1Title", "Reaction Sprint")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("sprintGames.game1Desc", "Tap the active glowing target as quickly as possible.")}
          </p>
        </div>
      </div>

      <Card className="border-border bg-gradient-to-br from-card to-background shadow-xl relative overflow-hidden">
        {/* Decorative corner glows */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <CardContent className="p-8 flex flex-col items-center justify-center min-h-[400px]">
          {gameState === "idle" && (
            <div className="text-center space-y-6 max-w-md">
              <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto text-yellow-500">
                <Zap className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">{t("sprintGames.startGame", "Start Game")}</h3>
                <p className="text-muted-foreground text-sm">
                  You will have 15 seconds to tap as many targets as possible. A correct hit rewards 1 XP, up to 25 XP.
                </p>
              </div>
              {highScore > 0 && (
                <div className="flex items-center justify-center gap-2 text-sm text-yellow-500 font-semibold bg-yellow-500/10 py-1.5 px-4 rounded-full w-fit mx-auto">
                  <Trophy className="w-4 h-4" />
                  {t("sprintGames.highScore", "High Score")}: {highScore}
                </div>
              )}
              <Button size="lg" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-6 text-lg rounded-xl shadow-lg shadow-primary/20 transition-all duration-300 transform hover:-translate-y-0.5" onClick={startCountdown}>
                {t("sprintGames.play", "Play Game")}
              </Button>
            </div>
          )}

          {gameState === "countdown" && (
            <div className="text-center space-y-4 animate-bounce">
              <p className="text-muted-foreground text-lg font-medium">{t("sprintGames.countdown", "Get Ready...")}</p>
              <div className="text-8xl font-black text-primary font-heading tracking-widest animate-ping">
                {countdown}
              </div>
            </div>
          )}

          {gameState === "playing" && (
            <div className="w-full max-w-md space-y-6">
              {/* Stat HUD */}
              <div className="flex justify-between items-center text-sm font-semibold bg-secondary/30 p-4 rounded-xl border border-border">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-primary" />
                  <span>
                    {t("sprintGames.timeLeft", "Time Left")}: <span className="text-primary text-base">{timeLeft}s</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-500" />
                  <span>
                    {t("sprintGames.score", "Score")}: <span className="text-yellow-500 text-base">{score}</span>
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <Progress value={(timeLeft / 15) * 100} className="h-2 bg-secondary/50 [&>div]:bg-primary transition-all duration-1000" />

              {/* Target Grid */}
              <div className="grid grid-cols-3 gap-4 mx-auto max-w-[320px]">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const isActive = idx === activeTarget;
                  return (
                    <div
                      key={idx}
                      onClick={(e) => handleTargetClick(idx, e)}
                      className={`relative aspect-square rounded-2xl cursor-pointer transition-all duration-200 border-2 flex items-center justify-center select-none overflow-hidden ${
                        isActive
                          ? "bg-gradient-to-br from-yellow-400 to-yellow-600 border-yellow-300 shadow-xl shadow-yellow-500/30 scale-105"
                          : "bg-secondary/40 border-border hover:bg-secondary/60 hover:border-muted-foreground/40"
                      }`}
                    >
                      {isActive && (
                        <>
                          {/* Pulsing ring */}
                          <span className="absolute inset-0 rounded-2xl border-2 border-yellow-200 animate-ping opacity-75" />
                          <Zap className="w-8 h-8 text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)] animate-pulse" />
                        </>
                      )}
                      
                      {/* Floating points/XP animation */}
                      {floatingXps.map((fxp) => (
                        <span
                          key={fxp.id}
                          style={{ left: fxp.x, top: fxp.y }}
                          className="absolute text-yellow-100 font-extrabold text-sm pointer-events-none animate-float-up shadow-sm select-none"
                        >
                          +{fxp.amount}
                        </span>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {gameState === "finished" && (
            <div className="text-center space-y-6 max-w-sm w-full">
              <div className="w-20 h-20 bg-yellow-500/10 rounded-full flex items-center justify-center mx-auto text-yellow-500 border border-yellow-500/20">
                <Trophy className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-bold text-foreground">{t("sprintGames.gameOver", "Game Over!")}</h3>
                <p className="text-muted-foreground text-sm">Great reflexes! Let's see your results.</p>
              </div>

              {/* Stats Card */}
              <div className="bg-secondary/20 border border-border p-4 rounded-xl space-y-3">
                <div className="flex justify-between items-center text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">{t("sprintGames.score", "Final Score")}</span>
                  <span className="font-bold text-foreground text-lg">{score}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">{t("sprintGames.avgReaction", "Avg Reaction")}</span>
                  <span className="font-bold text-primary">{avgReactionTime} ms</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">{t("sprintGames.xpAwarded", "XP Earned")}</span>
                  <span className="font-bold text-yellow-500 flex items-center gap-1">
                    <Zap className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                    +{xpEarned} XP
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Button size="lg" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl py-5" onClick={startCountdown}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  {t("sprintGames.restart", "Play Again")}
                </Button>
                <Button variant="outline" size="lg" className="w-full rounded-xl py-5" onClick={onBack}>
                  {t("sprintGames.backToArena", "Back to Arena")}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Adding custom CSS transitions for the floating XP element */}
      <style jsx global>{`
        @keyframes floatUp {
          0% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -120px) scale(1.4);
            opacity: 0;
          }
        }
        .animate-float-up {
          animation: floatUp 0.8s cubic-bezier(0.25, 1, 0.5, 1) forwards;
        }
      `}</style>
    </div>
  );
};
