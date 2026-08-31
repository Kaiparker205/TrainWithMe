"use client";

import React from "react";
import { X } from "lucide-react";
import type { MuscleGroup, Equipment, Difficulty } from "@/constants/exerciseData";
import {
  MUSCLE_LABELS, EQUIPMENT_LABELS,
  ALL_MUSCLES, ALL_EQUIPMENT, ALL_DIFFICULTIES,
} from "@/constants/exerciseData";

interface ExerciseFiltersProps {
  selectedMuscle: MuscleGroup | null;
  selectedEquipment: Equipment | null;
  selectedDifficulty: Difficulty | null;
  onMuscleChange: (m: MuscleGroup | null) => void;
  onEquipmentChange: (e: Equipment | null) => void;
  onDifficultyChange: (d: Difficulty | null) => void;
}

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  beginner:     "border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/20",
  intermediate: "border-yellow-500/40 bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20",
  advanced:     "border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20",
};

const EQUIPMENT_ICONS: Record<Equipment, string> = {
  barbell: "🏋️",
  dumbbell: "💪",
  bodyweight: "🤸",
  machine: "⚙️",
  cable: "🔗",
  kettlebell: "🫙",
  band: "🪢",
  "ez-bar": "📏",
};

function FilterChip({
  label,
  active,
  onClick,
  className = "",
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        px-3 py-1 rounded-full text-xs font-medium border transition-all duration-150
        ${active
          ? `bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/30 ${className}`
          : `border-border text-muted-foreground hover:bg-secondary/60 hover:text-foreground ${className}`
        }
      `}
    >
      {label}
    </button>
  );
}

export default function ExerciseFilters({
  selectedMuscle,
  selectedEquipment,
  selectedDifficulty,
  onMuscleChange,
  onEquipmentChange,
  onDifficultyChange,
}: ExerciseFiltersProps) {
  const hasFilters = selectedMuscle || selectedEquipment || selectedDifficulty;

  return (
    <div className="space-y-4">
      {/* Active filter pills */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 pb-2 border-b border-border">
          {selectedMuscle && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-medium">
              {MUSCLE_LABELS[selectedMuscle]}
              <button onClick={() => onMuscleChange(null)} className="hover:opacity-70">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {selectedEquipment && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-medium">
              {EQUIPMENT_LABELS[selectedEquipment]}
              <button onClick={() => onEquipmentChange(null)} className="hover:opacity-70">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {selectedDifficulty && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-medium capitalize">
              {selectedDifficulty}
              <button onClick={() => onDifficultyChange(null)} className="hover:opacity-70">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          <button
            onClick={() => { onMuscleChange(null); onEquipmentChange(null); onDifficultyChange(null); }}
            className="px-2.5 py-1 rounded-full bg-secondary/60 text-muted-foreground text-xs hover:bg-secondary border border-border transition-colors"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Difficulty */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Difficulty</p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_DIFFICULTIES.map((d) => (
            <button
              key={d}
              onClick={() => onDifficultyChange(selectedDifficulty === d ? null : d)}
              className={`
                px-3 py-1 rounded-full text-xs font-medium border transition-all duration-150 capitalize
                ${selectedDifficulty === d
                  ? "bg-primary text-primary-foreground border-primary"
                  : DIFFICULTY_COLORS[d]
                }
              `}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Equipment */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Equipment</p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_EQUIPMENT.map((eq) => (
            <FilterChip
              key={eq}
              label={`${EQUIPMENT_ICONS[eq]} ${EQUIPMENT_LABELS[eq]}`}
              active={selectedEquipment === eq}
              onClick={() => onEquipmentChange(selectedEquipment === eq ? null : eq)}
            />
          ))}
        </div>
      </div>

      {/* Muscle Group */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Muscle Group</p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_MUSCLES.map((m) => (
            <FilterChip
              key={m}
              label={MUSCLE_LABELS[m]}
              active={selectedMuscle === m}
              onClick={() => onMuscleChange(selectedMuscle === m ? null : m)}
              className="capitalize"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
