"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import BodyMapSVG from "./BodyMapSVG";
import type { Exercise } from "@/constants/exerciseData";
import { MUSCLE_LABELS, EQUIPMENT_LABELS } from "@/constants/exerciseData";
import {
  X, Dumbbell, CheckCircle2, Lightbulb, Plus, ChevronRight,
  BarChart3, Target, Zap, Play, Camera, Youtube, Check,
} from "lucide-react";

const PoseEstimator = dynamic(() => import("@/components/pose/PoseEstimator"), { ssr: false });

const DIFFICULTY_CONFIG = {
  beginner:     { label: "Beginner",     color: "bg-green-500/20 text-green-400 border-green-500/30" },
  intermediate: { label: "Intermediate", color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  advanced:     { label: "Advanced",     color: "bg-red-500/20 text-red-400 border-red-500/30" },
};

interface ExerciseModalProps {
  exercise: Exercise;
  onClose: () => void;
  inList: boolean;
  onAddToList: () => void;
  onRemoveFromList: () => void;
}

export default function ExerciseModal({ exercise, onClose, inList, onAddToList, onRemoveFromList }: ExerciseModalProps) {
  const { t } = useTranslation();
  const overlayRef = useRef<HTMLDivElement>(null);
  const [showPoseEstimator, setShowPoseEstimator] = useState(false);

  const mapExerciseToPoseKey = (id: string): string => {
    const lowercaseId = id.toLowerCase();
    if (lowercaseId.includes("squat")) return "squat";
    if (lowercaseId.includes("pushup") || lowercaseId.includes("push-up")) return "pushup";
    if (lowercaseId.includes("curl")) return "bicep_curl";
    if (lowercaseId.includes("lunge")) return "lunge";
    return "squat"; // default fallback
  };

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const handleToggleList = () => {
    if (inList) {
      onRemoveFromList();
    } else {
      onAddToList();
      onClose();
    }
  };

  const diff = DIFFICULTY_CONFIG[exercise.difficulty];

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="relative bg-card border border-border rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-slide-up">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-secondary/80 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 space-y-6">
          {/* ── Header ── */}
          <div className="flex items-start gap-4 pr-10">
            <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center shrink-0">
              <Dumbbell className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground leading-tight">{exercise.name}</h2>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${diff.color}`}>
                  {diff.label}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full border border-border bg-secondary/50 text-muted-foreground capitalize">
                  {EQUIPMENT_LABELS[exercise.equipment]}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full border border-border bg-secondary/50 text-muted-foreground capitalize">
                  {exercise.force}
                </span>
              </div>
            </div>
          </div>

          {/* ── Stats + Body Map ── */}
          <div className="grid grid-cols-2 gap-4">
            {/* Stats */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 bg-secondary/30 rounded-xl p-3">
                <BarChart3 className="w-5 h-5 text-primary shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Sets × Reps</p>
                  <p className="font-bold text-foreground">{exercise.sets} × {exercise.reps}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-secondary/30 rounded-xl p-3">
                <Target className="w-5 h-5 text-primary shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Primary Muscle</p>
                  <p className="font-bold text-foreground capitalize">{MUSCLE_LABELS[exercise.primaryMuscle]}</p>
                </div>
              </div>
              {exercise.secondaryMuscles.length > 0 && (
                <div className="flex items-start gap-3 bg-secondary/30 rounded-xl p-3">
                  <Zap className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Secondary Muscles</p>
                    <div className="flex flex-wrap gap-1">
                      {exercise.secondaryMuscles.map((m) => (
                        <span key={m} className="text-xs px-1.5 py-0.5 rounded bg-secondary/60 text-muted-foreground capitalize">
                          {MUSCLE_LABELS[m]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Body Map */}
            <div className="bg-secondary/20 rounded-2xl p-3 border border-border">
              <BodyMapSVG
                activeMuscle={null}
                onMuscleClick={() => {}}
                highlightPrimary={exercise.primaryMuscle}
                highlightSecondary={exercise.secondaryMuscles}
                readOnly
              />
            </div>
          </div>

          {/* ── Video Demonstration ── */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
              <Play className="w-4 h-4 text-primary fill-primary/20" />
              Video Demonstration
            </h3>
            {exercise.video ? (
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-border bg-black/40 shadow-xl backdrop-blur-sm">
                <iframe
                  src={`https://www.youtube.com/embed/${exercise.video}?rel=0&modestbranding=1`}
                  title={`${exercise.name} Video Demonstration`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full border-0"
                />
              </div>
            ) : (
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${exercise.name} exercise tutorial`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex aspect-video w-full items-center justify-center gap-2 rounded-2xl border border-border bg-black/40 text-sm text-muted-foreground shadow-xl backdrop-blur-sm hover:text-foreground hover:border-primary/40 transition-colors"
              >
                <Youtube className="w-5 h-5" />
                Search &quot;{exercise.name}&quot; tutorials on YouTube
              </a>
            )}
          </div>

          {/* ── Instructions ── */}
          <div>
            <h3 className="font-semibold text-sm text-foreground flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              How to Perform
            </h3>
            <ol className="space-y-2">
              {exercise.instructions.map((step, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <p className="text-muted-foreground leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          </div>

          {/* ── Tips ── */}
          {exercise.tips.length > 0 && (
            <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-2xl p-4">
              <h3 className="font-semibold text-sm text-yellow-500 flex items-center gap-2 mb-3">
                <Lightbulb className="w-4 h-4" />
                Pro Tips
              </h3>
              <ul className="space-y-2">
                {exercise.tips.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                    <ChevronRight className="w-4 h-4 text-yellow-500/70 shrink-0 mt-0.5" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ── Pose Estimator AI Camera ── */}
          {showPoseEstimator && (
            <div className="border border-border/80 rounded-2xl p-4 bg-secondary/15 shadow-inner space-y-3">
              <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                <Camera className="w-4 h-4 text-primary animate-pulse" />
                AI Camera Form Check
              </h3>
              <PoseEstimator defaultExercise={mapExerciseToPoseKey(exercise.id)} />
            </div>
          )}

          {/* ── CTA ── */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleToggleList}
              variant={inList ? "outline" : "default"}
              className={`flex-1 py-5 text-base font-semibold rounded-xl transition-all hover:-translate-y-0.5 ${
                inList
                  ? "border-primary/40 text-primary hover:bg-primary/5"
                  : "bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
              }`}
            >
              {inList ? (
                <>
                  <Check className="w-5 h-5 mr-2" />
                  Added — Remove
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5 mr-2" />
                  Add to My Workout
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowPoseEstimator(!showPoseEstimator)}
              className="flex-1 py-5 text-base font-semibold rounded-xl border-primary/20 hover:border-primary/45 text-foreground hover:bg-primary/5 transition-all hover:-translate-y-0.5"
            >
              <Camera className="w-5 h-5 mr-2 text-primary" />
              {showPoseEstimator ? "Hide AI Camera" : "AI Camera Form Check"}
            </Button>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-fade-in { animation: fadeIn 0.2s ease-out; }
        .animate-slide-up { animation: slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
      `}</style>
    </div>
  );
}
