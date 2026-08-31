"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAddXP } from "@/hooks/useGamification";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Timer, Trophy, Zap, RefreshCw, ChevronLeft, Activity, Keyboard } from "lucide-react";
import { toast } from "sonner";

export const CardioTap = ({ onBack }: { onBack: () => void }) => {
  const { t } = useTranslation();
  const addXp = useAddXP();

  // Game States
  const [gameState, setGameState] = useState<"idle" | "countdown" | "playing" | "finished">("idle");
  const [countdown, setCountdown] = useState(3);
  const [distance, setDistance] = useState(0); // 0 to 100 meters
  const [elapsedTime, setElapsedTime] = useState(0); // seconds
  const [highScore, setHighScore] = useState<number | null>(null); // best time (seconds, lower is better)
  const [xpEarned, setXpEarned] = useState(0);

  // Input states
  const [lastKey, setLastKey] = useState<"left" | "right" | null>(null);
  const [tps, setTps] = useState(0); // Taps per second

  // Refs for tracking time
  const startTimeRef = useRef<number>(0);
  const requestRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  // Load High Score
  useEffect(() => {
    const saved = localStorage.getItem("sprint_games_cardiotap_highscore");
    if (saved) {
      setHighScore(parseFloat(saved));
    }
  }, []);

  // Cleanup anim frame
  useEffect(() => {
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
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

  // Game Loop for updating timer & TPS
  const updateGame = () => {
    if (gameState !== "playing") return;

    const currentSecs = (Date.now() - startTimeRef.current) / 1000;
    setElapsedTime(parseFloat(currentSecs.toFixed(2)));

    // Calculate TPS based on taps in the last 1 second
    const now = Date.now();
    tapTimesRef.current = tapTimesRef.current.filter((t) => now - t < 1000);
    setTps(tapTimesRef.current.length);

    requestRef.current = requestAnimationFrame(updateGame);
  };

  useEffect(() => {
    if (gameState === "playing") {
      startTimeRef.current = Date.now();
      requestRef.current = requestAnimationFrame(updateGame);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState]);

  // Keyboard handler
  useEffect(() => {
    if (gameState !== "playing") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "a" || e.key === "ArrowLeft") {
        registerTap("left");
      } else if (key === "d" || e.key === "ArrowRight") {
        registerTap("right");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameState, lastKey]);

  const startCountdown = () => {
    setCountdown(3);
    setDistance(0);
    setElapsedTime(0);
    setLastKey(null);
    setTps(0);
    tapTimesRef.current = [];
    setGameState("countdown");
  };

  const startGamePlay = () => {
    setGameState("playing");
  };

  const registerTap = (side: "left" | "right") => {
    if (gameState !== "playing") return;

    tapTimesRef.current.push(Date.now());

    // Alternate tap logic
    if (lastKey === null || lastKey !== side) {
      // Correct alternation
      setDistance((prev) => {
        const nextDist = prev + 1.25; // 1.25 meters per correct alternate tap (80 taps to finish)
        if (nextDist >= 100) {
          endGame(100);
          return 100;
        }
        return nextDist;
      });
    } else {
      // Non-alternating tap: slight penalty/stumble (less distance)
      setDistance((prev) => {
        const nextDist = prev + 0.3; // Much slower progress
        if (nextDist >= 100) {
          endGame(100);
          return 100;
        }
        return nextDist;
      });
    }

    setLastKey(side);
  };

  const endGame = (finalDistance: number) => {
    setGameState("finished");
    const finalTime = parseFloat(((Date.now() - startTimeRef.current) / 1000).toFixed(2));
    setElapsedTime(finalTime);

    // Calculate XP based on finish time
    let earned = 10; // Base finish XP
    if (finalTime < 8.0) earned = 25; // Elite
    else if (finalTime < 12.0) earned = 20; // Pro
    else if (finalTime < 16.0) earned = 15; // Active

    setXpEarned(earned);

    if (earned > 0) {
      addXp.mutate(
        { amount: earned, reason: `Sprint Game: Cardio Tap Sprint (Time: ${finalTime}s)` },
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

    // Save High Score (lower is better)
    if (highScore === null || finalTime < highScore) {
      setHighScore(finalTime);
      localStorage.setItem("sprint_games_cardiotap_highscore", finalTime.toString());
      toast.success("New High Score!", { icon: "🏆" });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="text-muted-foreground hover:text-foreground">
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="w-6 h-6 text-red-500 animate-pulse" />
            {t("sprintGames.game2Title", "Cardio Tap Sprint")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("sprintGames.game2Desc", "Sprint to the finish line by alternately tapping left and right controls.")}
          </p>
        </div>
      </div>

      <Card className="border-border bg-gradient-to-br from-card to-background shadow-xl relative overflow-hidden">
        {/* Decorative corner glows */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <CardContent className="p-8 flex flex-col items-center justify-center min-h-[400px]">
          {gameState === "idle" && (
            <div className="text-center space-y-6 max-w-md">
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto text-red-500">
                <Activity className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">{t("sprintGames.startGame", "Start Game")}</h3>
                <p className="text-muted-foreground text-sm">
                  Complete the 100m sprint as fast as possible. Use keyboard keys <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs border border-border">A</kbd> and <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs border border-border">D</kbd> or the on-screen buttons alternately to reach maximum speed!
                </p>
              </div>
              {highScore !== null && (
                <div className="flex items-center justify-center gap-2 text-sm text-red-400 font-semibold bg-red-500/10 py-1.5 px-4 rounded-full w-fit mx-auto">
                  <Trophy className="w-4 h-4 text-red-500" />
                  {t("sprintGames.highScore", "Best Time")}: {highScore}s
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
            <div className="w-full max-w-lg space-y-8">
              {/* HUD */}
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-secondary/30 p-3 rounded-xl border border-border">
                  <span className="block text-xs text-muted-foreground uppercase tracking-wider">Time</span>
                  <span className="text-xl font-bold text-primary font-mono">{elapsedTime}s</span>
                </div>
                <div className="bg-secondary/30 p-3 rounded-xl border border-border">
                  <span className="block text-xs text-muted-foreground uppercase tracking-wider">Speed</span>
                  <span className="text-xl font-bold text-yellow-500 font-mono">{tps} TPS</span>
                </div>
                <div className="bg-secondary/30 p-3 rounded-xl border border-border">
                  <span className="block text-xs text-muted-foreground uppercase tracking-wider">Distance</span>
                  <span className="text-xl font-bold text-green-500 font-mono">{Math.floor(distance)}m</span>
                </div>
              </div>

              {/* Running Track */}
              <div className="relative bg-neutral-900 border border-neutral-800 h-24 rounded-2xl overflow-hidden flex flex-col justify-center px-4">
                {/* Lane divider */}
                <div className="absolute top-1/2 left-0 right-0 border-t border-dashed border-neutral-700 w-full" />
                
                {/* Track lines / visual markers */}
                <div className="absolute inset-y-0 left-1/4 w-0 border-r border-neutral-800" />
                <div className="absolute inset-y-0 left-2/4 w-0 border-r border-neutral-800" />
                <div className="absolute inset-y-0 left-3/4 w-0 border-r border-neutral-800" />

                {/* Start line */}
                <div className="absolute inset-y-0 left-6 border-r-2 border-white/50" />
                
                {/* Finish line */}
                <div className="absolute inset-y-0 right-6 border-r-4 border-double border-red-500 flex items-center justify-center">
                  <span className="text-[10px] text-red-500 font-bold uppercase rotate-90 translate-x-2">Finish</span>
                </div>

                {/* Running Avatar */}
                <div
                  style={{ left: `calc(1.5rem + ${distance * 0.82}%)` }}
                  className="absolute transition-all duration-75 transform -translate-y-1/2 top-1/2 flex flex-col items-center justify-center"
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tps > 6 ? "bg-red-500 animate-bounce text-white shadow-lg shadow-red-500/50" : "bg-neutral-600 text-neutral-200"}`}>
                    <Zap className={`w-5 h-5 ${tps > 6 ? "animate-pulse fill-white" : ""}`} />
                  </div>
                  {tps > 6 && (
                    <span className="absolute -left-6 top-1/2 -translate-y-1/2 w-4 h-1 bg-red-400 opacity-60 blur-[1px] animate-ping" />
                  )}
                </div>
              </div>

              {/* Input Hints */}
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground bg-secondary/20 py-2 px-4 rounded-full w-fit mx-auto">
                <Keyboard className="w-4 h-4 text-primary" />
                <span>Alternate keys <kbd className="px-1 py-0.5 bg-muted rounded text-xs border border-border">A</kbd> and <kbd className="px-1 py-0.5 bg-muted rounded text-xs border border-border">D</kbd> or tap the buttons below</span>
              </div>

              {/* On-screen controls for touch devices */}
              <div className="grid grid-cols-2 gap-6 pt-4">
                <button
                  onTouchStart={() => registerTap("left")}
                  onMouseDown={() => registerTap("left")}
                  className={`py-8 text-xl font-bold rounded-2xl border-2 active:scale-95 transition-all select-none ${
                    lastKey === "left"
                      ? "bg-secondary/40 border-muted text-muted-foreground"
                      : "bg-gradient-to-br from-primary/80 to-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                  }`}
                >
                  {t("sprintGames.left", "LEFT (A)")}
                </button>
                <button
                  onTouchStart={() => registerTap("right")}
                  onMouseDown={() => registerTap("right")}
                  className={`py-8 text-xl font-bold rounded-2xl border-2 active:scale-95 transition-all select-none ${
                    lastKey === "right"
                      ? "bg-secondary/40 border-muted text-muted-foreground"
                      : "bg-gradient-to-br from-primary/80 to-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                  }`}
                >
                  {t("sprintGames.right", "RIGHT (D)")}
                </button>
              </div>
            </div>
          )}

          {gameState === "finished" && (
            <div className="text-center space-y-6 max-w-sm w-full">
              <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto text-red-500 border border-red-500/20">
                <Trophy className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-bold text-foreground">{t("sprintGames.gameOver", "Finish Line Reached!")}</h3>
                <p className="text-muted-foreground text-sm">Amazing sprint! Here are your training stats.</p>
              </div>

              {/* Stats Card */}
              <div className="bg-secondary/20 border border-border p-4 rounded-xl space-y-3">
                <div className="flex justify-between items-center text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Sprint Time</span>
                  <span className="font-bold text-foreground text-lg">{elapsedTime}s</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Rank Rating</span>
                  <span className="font-bold text-primary">
                    {elapsedTime < 8.0 ? "🏅 Elite Athlete" : elapsedTime < 12.0 ? "🏃 Professional" : elapsedTime < 16.0 ? "👟 Active Runner" : "🚶 Jogger"}
                  </span>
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
    </div>
  );
};
