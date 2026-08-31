"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAddXP } from "@/hooks/useGamification";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Timer, Trophy, Zap, RefreshCw, ChevronLeft, HelpCircle, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

interface Question {
  id: number;
  question: string;
  options: string[];
  answerIndex: number; // 0-based
  explanation: string;
}

const QUIZ_QUESTIONS: Question[] = [
  {
    id: 1,
    question: "Which muscle is primarily targeted during a standard pull-up?",
    options: ["Latissimus Dorsi (Lats)", "Pectoralis Major (Chest)", "Quadriceps (Thighs)", "Gluteus Maximus (Glutes)"],
    answerIndex: 0,
    explanation: "Pull-ups are a pull exercise that primarily targets the latissimus dorsi muscles in your back."
  },
  {
    id: 2,
    question: "How many calories are provided by one gram of dietary fat?",
    options: ["4 kcal", "7 kcal", "9 kcal", "11 kcal"],
    answerIndex: 2,
    explanation: "Fats are the most energy-dense macronutrient, providing 9 kcal per gram. Carbs and proteins provide 4 kcal."
  },
  {
    id: 3,
    question: "What does HIIT stand for in fitness terminology?",
    options: [
      "High-Impact Interval Therapy",
      "High-Intensity Incline Training",
      "High-Intensity Interval Training",
      "Home-Interval Intensity Training"
    ],
    answerIndex: 2,
    explanation: "HIIT stands for High-Intensity Interval Training, which alternates short periods of intense effort with recovery."
  },
  {
    id: 4,
    question: "Which of the following vitamins is water-soluble?",
    options: ["Vitamin A", "Vitamin C", "Vitamin D", "Vitamin K"],
    answerIndex: 1,
    explanation: "Vitamin C and all B vitamins are water-soluble, meaning they dissolve in water and are not stored by the body."
  },
  {
    id: 5,
    question: "What is the primary energy source for high-intensity, short sprints?",
    options: ["Carbohydrates / Glycogen", "Dietary Fats", "Proteins", "Oxygen"],
    answerIndex: 0,
    explanation: "Short, explosive sprints rely heavily on anaerobic glycolysis, which breaks down carbohydrates for rapid energy."
  },
  {
    id: 6,
    question: "Which organ produces insulin to regulate blood sugar levels?",
    options: ["Liver", "Pancreas", "Kidney", "Stomach"],
    answerIndex: 1,
    explanation: "The pancreas produces insulin, a hormone that regulates glucose levels in the bloodstream."
  },
  {
    id: 7,
    question: "What type of muscle contraction involves shortening of the muscle under load?",
    options: ["Eccentric contraction", "Concentric contraction", "Isometric contraction", "Passive stretching"],
    answerIndex: 1,
    explanation: "Concentric contractions cause the muscle to shorten (e.g. lifting phase of a bicep curl). Eccentric is lengthening."
  },
  {
    id: 8,
    question: "How many bones are in a healthy adult human body?",
    options: ["106", "206", "306", "406"],
    answerIndex: 1,
    explanation: "The adult human skeleton consists of 206 bones, down from around 270 bones at birth due to bone fusion."
  },
  {
    id: 9,
    question: "Which macronutrient has the highest Thermic Effect of Food (TEF)?",
    options: ["Carbohydrates", "Fats", "Protein", "Alcohol"],
    answerIndex: 2,
    explanation: "Protein requires the most energy to digest, absorb, and process—about 20-30% of its energy content is burned during digestion."
  },
  {
    id: 10,
    question: "What is the normal resting heart rate range for most healthy adults?",
    options: ["30-50 bpm", "60-100 bpm", "100-120 bpm", "120-150 bpm"],
    answerIndex: 1,
    explanation: "A normal resting heart rate for adults ranges from 60 to 100 beats per minute. Highly trained athletes may be lower."
  }
];

export const FitQuiz = ({ onBack }: { onBack: () => void }) => {
  const { t } = useTranslation();
  const addXp = useAddXP();

  // Game States
  const [gameState, setGameState] = useState<"idle" | "countdown" | "playing" | "finished">("idle");
  const [countdown, setCountdown] = useState(3);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswerIdx, setSelectedAnswerIdx] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Timer state for current question
  const [timerProgress, setTimerProgress] = useState(100); // percentage 100 to 0
  const [timeLeft, setTimeLeft] = useState(5.0); // 5 seconds per question

  const [highScore, setHighScore] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);

  // Refs for tracking timer
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const timeLimit = 5.0; // 5.0 seconds

  // Load High Score
  useEffect(() => {
    const saved = localStorage.getItem("sprint_games_fitquiz_highscore");
    if (saved) {
      setHighScore(parseInt(saved));
    }
  }, []);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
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

  // Question Timer effect
  useEffect(() => {
    if (gameState !== "playing" || selectedAnswerIdx !== null) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      return;
    }

    const intervalStepMs = 50; // Update every 50ms for smoothness
    const totalSteps = (timeLimit * 1000) / intervalStepMs;
    let currentStep = 0;

    timerIntervalRef.current = setInterval(() => {
      currentStep++;
      const pct = Math.max(0, 100 - (currentStep / totalSteps) * 100);
      const secondsLeft = Math.max(0, timeLimit - (currentStep * intervalStepMs) / 1000);
      
      setTimerProgress(pct);
      setTimeLeft(parseFloat(secondsLeft.toFixed(1)));

      if (currentStep >= totalSteps) {
        clearInterval(timerIntervalRef.current!);
        handleAnswerSelection(-1); // Timeout
      }
    }, intervalStepMs);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [gameState, currentQuestionIdx, selectedAnswerIdx]);

  const startCountdown = () => {
    // Select 5 random questions for this run
    const shuffled = [...QUIZ_QUESTIONS].sort(() => 0.5 - Math.random());
    setQuestions(shuffled.slice(0, 5));
    
    setCountdown(3);
    setCurrentQuestionIdx(0);
    setSelectedAnswerIdx(null);
    setIsCorrect(null);
    setScore(0);
    setGameState("countdown");
  };

  const startGamePlay = () => {
    setGameState("playing");
    setTimerProgress(100);
    setTimeLeft(timeLimit);
  };

  const handleAnswerSelection = (index: number) => {
    if (selectedAnswerIdx !== null) return; // Already selected

    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    setSelectedAnswerIdx(index);
    const correctIdx = questions[currentQuestionIdx].answerIndex;
    const correct = index === correctIdx;
    setIsCorrect(correct);

    if (correct) {
      setScore((prev) => prev + 1);
      toast.success("Correct!", { duration: 800 });
    } else {
      if (index === -1) {
        toast.error("Time's Up!", { duration: 1000 });
      } else {
        toast.error("Incorrect!", { duration: 1000 });
      }
    }

    // Wait 2 seconds to show answer feedback and explanation, then move to next
    setTimeout(() => {
      setSelectedAnswerIdx(null);
      setIsCorrect(null);
      
      if (currentQuestionIdx < 4) {
        setCurrentQuestionIdx((prev) => prev + 1);
        setTimerProgress(100);
        setTimeLeft(timeLimit);
      } else {
        endGame();
      }
    }, 2200);
  };

  const endGame = () => {
    setGameState("finished");

    // XP: 5 XP per correct answer, max 25 XP
    const earned = score * 5;
    setXpEarned(earned);

    if (earned > 0) {
      addXp.mutate(
        { amount: earned, reason: `Sprint Game: Fit Quiz (Score: ${score}/5)` },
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
      localStorage.setItem("sprint_games_fitquiz_highscore", score.toString());
      toast.success("New High Score!", { icon: "🏆" });
    }
  };

  const currentQuestion = questions[currentQuestionIdx];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="text-muted-foreground hover:text-foreground">
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-blue-500 animate-pulse" />
            {t("sprintGames.game3Title", "Fit Quiz Sprint")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("sprintGames.game3Desc", "Answer rapid-fire health and fitness questions under pressure.")}
          </p>
        </div>
      </div>

      <Card className="border-border bg-gradient-to-br from-card to-background shadow-xl relative overflow-hidden">
        {/* Decorative corner glows */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <CardContent className="p-8 flex flex-col items-center justify-center min-h-[400px]">
          {gameState === "idle" && (
            <div className="text-center space-y-6 max-w-md">
              <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto text-blue-500">
                <HelpCircle className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">{t("sprintGames.startGame", "Start Game")}</h3>
                <p className="text-muted-foreground text-sm">
                  You will be given 5 fitness questions. You have exactly 5 seconds to answer each. Each correct answer awards 5 XP, up to 25 XP!
                </p>
              </div>
              {highScore > 0 && (
                <div className="flex items-center justify-center gap-2 text-sm text-blue-400 font-semibold bg-blue-500/10 py-1.5 px-4 rounded-full w-fit mx-auto">
                  <Trophy className="w-4 h-4 text-blue-500" />
                  {t("sprintGames.highScore", "Best Score")}: {highScore}/5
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

          {gameState === "playing" && currentQuestion && (
            <div className="w-full max-w-lg space-y-6">
              {/* Stat HUD */}
              <div className="flex justify-between items-center text-sm font-semibold bg-secondary/30 p-4 rounded-xl border border-border">
                <div className="flex items-center gap-2">
                  <Timer className={`w-4 h-4 ${timeLeft < 2.0 ? "text-red-500 animate-spin" : "text-primary"}`} />
                  <span>
                    {t("sprintGames.timeLeft", "Time")}: <span className={`text-base font-mono ${timeLeft < 2.0 ? "text-red-500" : "text-primary"}`}>{timeLeft}s</span>
                  </span>
                </div>
                <span className="text-muted-foreground">Question {currentQuestionIdx + 1}/5</span>
                <span>
                  Score: <span className="text-yellow-500 text-base font-mono">{score}/5</span>
                </span>
              </div>

              {/* Countdown Timer bar */}
              <Progress
                value={timerProgress}
                className={`h-2 bg-secondary/50 transition-all duration-75 ${
                  timeLeft < 2.0 ? "[&>div]:bg-red-500" : "[&>div]:bg-blue-500"
                }`}
              />

              {/* Question Text */}
              <div className="bg-secondary/15 border border-border p-6 rounded-2xl min-h-[100px] flex items-center justify-center text-center">
                <p className="text-lg font-bold text-foreground">{currentQuestion.question}</p>
              </div>

              {/* Option choices */}
              <div className="grid grid-cols-1 gap-3">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedAnswerIdx === idx;
                  const isCorrectAnswer = idx === currentQuestion.answerIndex;
                  
                  let buttonStyle = "bg-secondary/40 border-border hover:bg-secondary/60 hover:border-muted-foreground/30";
                  let feedbackIcon = null;

                  if (selectedAnswerIdx !== null) {
                    if (isCorrectAnswer) {
                      buttonStyle = "bg-green-500/20 border-green-500 text-green-300 font-bold scale-[1.02]";
                      feedbackIcon = <CheckCircle className="w-5 h-5 text-green-500 absolute right-4" />;
                    } else if (isSelected) {
                      buttonStyle = "bg-red-500/20 border-red-500 text-red-300 font-bold scale-[0.98] animate-shake";
                      feedbackIcon = <XCircle className="w-5 h-5 text-red-500 absolute right-4" />;
                    } else {
                      buttonStyle = "bg-secondary/10 border-border/40 text-muted-foreground opacity-50";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleAnswerSelection(idx)}
                      disabled={selectedAnswerIdx !== null}
                      className={`relative w-full py-4 px-6 text-left rounded-xl border-2 transition-all flex items-center ${buttonStyle}`}
                    >
                      <span className="mr-3 font-semibold text-primary">{String.fromCharCode(65 + idx)}.</span>
                      <span className="text-sm font-medium pr-8">{option}</span>
                      {feedbackIcon}
                    </button>
                  );
                })}
              </div>

              {/* Explanation section if answered */}
              {selectedAnswerIdx !== null && (
                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl animate-fade-in">
                  <p className="text-xs text-blue-300 font-medium leading-relaxed">
                    <span className="font-bold">Fact:</span> {currentQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          )}

          {gameState === "finished" && (
            <div className="text-center space-y-6 max-w-sm w-full">
              <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto text-blue-500 border border-blue-500/20">
                <Trophy className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <h3 className="text-2xl font-bold text-foreground">{t("sprintGames.gameOver", "Quiz Complete!")}</h3>
                <p className="text-muted-foreground text-sm">Nicely done! Let's see your knowledge metrics.</p>
              </div>

              {/* Stats Card */}
              <div className="bg-secondary/20 border border-border p-4 rounded-xl space-y-3">
                <div className="flex justify-between items-center text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Score</span>
                  <span className="font-bold text-foreground text-lg">{score} / 5 Correct</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b border-border/50 pb-2">
                  <span className="text-muted-foreground">Accuracy</span>
                  <span className="font-bold text-primary">{score * 20}%</span>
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
      
      {/* CSS transitions */}
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out forwards;
        }
        .animate-shake {
          animation: shake 0.2s ease-in-out 2;
        }
      `}</style>
    </div>
  );
};
