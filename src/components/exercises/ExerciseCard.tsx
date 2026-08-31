"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import type { Exercise } from "@/constants/exerciseData";
import { MUSCLE_LABELS, EQUIPMENT_LABELS } from "@/constants/exerciseData";
import {
  Dumbbell, BarChart3, Zap, ChevronRight,
} from "lucide-react";

const DIFFICULTY_CONFIG = {
  beginner: { label: "Beginner", color: "bg-green-500/20 text-green-400 border-green-500/30" },
  intermediate: { label: "Intermediate", color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  advanced: { label: "Advanced", color: "bg-red-500/20 text-red-400 border-red-500/30" },
};

const MUSCLE_COLORS: Record<string, string> = {
  chest: "text-rose-400",
  back: "text-blue-400",
  lats: "text-blue-400",
  shoulders: "text-purple-400",
  biceps: "text-orange-400",
  triceps: "text-amber-400",
  abs: "text-cyan-400",
  obliques: "text-teal-400",
  quads: "text-green-400",
  hamstrings: "text-emerald-400",
  glutes: "text-pink-400",
  calves: "text-lime-400",
  traps: "text-violet-400",
  forearms: "text-yellow-400",
};

const EQUIPMENT_ICONS: Partial<Record<string, React.ReactNode>> = {
  barbell: <span className="text-[10px] font-bold">BB</span>,
  dumbbell: <span className="text-[10px] font-bold">DB</span>,
  bodyweight: <span className="text-[10px] font-bold">BW</span>,
  machine: <span className="text-[10px] font-bold">MC</span>,
  cable: <span className="text-[10px] font-bold">CA</span>,
  kettlebell: <span className="text-[10px] font-bold">KB</span>,
  band: <span className="text-[10px] font-bold">RB</span>,
  "ez-bar": <span className="text-[10px] font-bold">EZ</span>,
};

interface ExerciseCardProps {
  exercise: Exercise;
  onClick: () => void;
}

export default function ExerciseCard({ exercise, onClick }: ExerciseCardProps) {
  const diff = DIFFICULTY_CONFIG[exercise.difficulty];
  const muscleColor = MUSCLE_COLORS[exercise.primaryMuscle] || "text-primary";

  return (
    <button
      onClick={onClick}
      className="group w-full text-left bg-card border border-border rounded-2xl p-4 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
    >
      {/* Equipment badge + icon area */}
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 bg-secondary/60 rounded-xl flex items-center justify-center text-muted-foreground border border-border group-hover:border-primary/30 transition-colors">
          {EQUIPMENT_ICONS[exercise.equipment] || <Dumbbell className="w-4 h-4" />}
        </div>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${diff.color}`}>
          {diff.label}
        </span>
      </div>

      {/* Exercise Name */}
      <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors leading-tight mb-2 line-clamp-2">
        {exercise.name}
      </h3>

      {/* Muscle group */}
      <div className={`flex items-center gap-1 text-xs font-medium ${muscleColor} mb-3`}>
        <Zap className="w-3 h-3" />
        <span className="capitalize">{MUSCLE_LABELS[exercise.primaryMuscle]}</span>
      </div>

      {/* Footer: equipment + sets/reps */}
      <div className="flex items-center justify-between mt-auto">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <BarChart3 className="w-3 h-3" />
          <span>{exercise.sets} × {exercise.reps}</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="capitalize">{EQUIPMENT_LABELS[exercise.equipment]}</span>
          <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>

      {/* Secondary muscles tags */}
      {exercise.secondaryMuscles.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-border/50">
          {exercise.secondaryMuscles.slice(0, 2).map((m) => (
            <span
              key={m}
              className="text-[10px] px-1.5 py-0.5 rounded bg-secondary/50 text-muted-foreground capitalize"
            >
              {MUSCLE_LABELS[m]}
            </span>
          ))}
          {exercise.secondaryMuscles.length > 2 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary/50 text-muted-foreground">
              +{exercise.secondaryMuscles.length - 2}
            </span>
          )}
        </div>
      )}
    </button>
  );
}
