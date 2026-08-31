"use client";

import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Input } from "@/components/ui/input";
import PoseEstimator from "@/components/pose/PoseEstimator";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import BodyMapSVG from "@/components/exercises/BodyMapSVG";
import ExerciseCard from "@/components/exercises/ExerciseCard";
import ExerciseModal from "@/components/exercises/ExerciseModal";
import ExerciseFilters from "@/components/exercises/ExerciseFilters";
import {
  exercises,
  type Exercise,
  type MuscleGroup,
  type Equipment,
  type Difficulty,
} from "@/constants/exerciseData";
import { Search, BookOpen, SlidersHorizontal, X, Dumbbell, Zap, Activity, PanelLeftClose, PanelLeft, ListChecks, ArrowRight } from "lucide-react";

// ─── animation variants ──────────────────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: i * 0.06 },
  }),
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: i * 0.04 },
  }),
  exit: { opacity: 0, y: -10, scale: 0.96, transition: { duration: 0.2 } },
};

const sidebarVariants: Variants = {
  hidden: { opacity: 0, x: -30 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

// ─── floating orbs ───────────────────────────────────────────────────────────
interface OrbConfig {
  size: number; color: string; delay: number;
  top?: string; bottom?: string; left?: string; right?: string;
}
const ORBS: OrbConfig[] = [
  { size: 340, top: "-8%", left: "-6%", color: "hsl(var(--primary)/0.12)", delay: 0 },
  { size: 280, top: "30%", right: "-5%", color: "hsl(var(--primary)/0.08)", delay: 1.4 },
  { size: 200, bottom: "5%", left: "40%", color: "hsl(var(--primary)/0.07)", delay: 2.8 },
  { size: 160, top: "60%", left: "-3%", color: "hsl(var(--primary)/0.06)", delay: 0.7 },
];

export default function ExercisesPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { toast } = useToast();

  // ── filter state ──────────────────────────────────────────────────────────
  const [query, setQuery] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [poseExercise, setPoseExercise] = useState<Exercise | null>(null);
  const driverRef = useRef<any>(null);
  const hasSeenTour = useRef(false);

  // ── "add to my workout" list — build up multiple exercises, then confirm ──
  const [workoutList, setWorkoutList] = useState<Exercise[]>([]);

  const addToList = useCallback((exercise: Exercise) => {
    setWorkoutList((prev) => (prev.some((e) => e.id === exercise.id) ? prev : [...prev, exercise]));
    toast({ title: `${exercise.name} added to your list` });
  }, [toast]);

  const removeFromList = useCallback((id: string) => {
    setWorkoutList((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearList = useCallback(() => setWorkoutList([]), []);

  const confirmList = useCallback(() => {
    if (workoutList.length === 0) return;
    const existingRaw = sessionStorage.getItem("prefill_exercise");
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    const payload = [
      ...existing,
      ...workoutList.map((ex) => ({ name: ex.name, sets: ex.sets, reps: ex.reps, duration: "", rest: "" })),
    ];
    sessionStorage.setItem("prefill_exercise", JSON.stringify(payload));
    setWorkoutList([]);
    router.push("/training");
  }, [workoutList, router]);

  useEffect(() => {
    const tourEnabled = localStorage.getItem('drivejs_exercises_tour_enabled') !== 'false';
    const hasSeenExercisesTour = localStorage.getItem('drivejs_exercises_tour_seen');

    if (tourEnabled && !hasSeenExercisesTour && !hasSeenTour.current) {
      hasSeenTour.current = true;
      const driverObj = driver({
        showProgress: true,
        steps: [
          {
            element: '#body-map-card',
            popover: {
              title: t('exercises.tour.bodyMapTitle', 'Body Map Filters'),
              description: t('exercises.tour.bodyMapDesc', 'Click on any muscle group to filter exercises targeting that specific area.'),
            },
          },
          {
            element: '#filters-panel',
            popover: {
              title: t('exercises.tour.filtersTitle', 'Detailed Filters'),
              description: t('exercises.tour.filtersDesc', 'Further refine exercises by equipment, difficulty, or secondary muscles.'),
            },
          },
          {
            element: '#search-bar',
            popover: {
              title: t('exercises.tour.searchTitle', 'Search Exercises'),
              description: t('exercises.tour.searchDesc', 'Know what you are looking for? Type the name of the exercise here.'),
            },
          },
          {
            element: '#exercise-grid',
            popover: {
              title: t('exercises.tour.gridTitle', 'Exercise Library'),
              description: t('exercises.tour.gridDesc', 'Browse through the exercises. Click on any card to see detailed instructions, videos, and tips.'),
            },
          }
        ],
        onCloseClick: () => {
          localStorage.setItem('drivejs_exercises_tour_seen', 'true');
        },
        onDestroyed: () => {
          localStorage.setItem('drivejs_exercises_tour_seen', 'true');
        },
      });
      driverRef.current = driverObj;
      driverObj.drive();
    }
  }, [t]);

  // ── filtered list ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return exercises.filter((ex) => {
      const q = query.toLowerCase();
      const matchQuery =
        !query ||
        ex.name.toLowerCase().includes(q) ||
        ex.primaryMuscle.toLowerCase().includes(q);
      const matchMuscle =
        !selectedMuscle ||
        ex.primaryMuscle === selectedMuscle ||
        ex.secondaryMuscles.includes(selectedMuscle);
      const matchEquip = !selectedEquipment || ex.equipment === selectedEquipment;
      const matchDiff = !selectedDifficulty || ex.difficulty === selectedDifficulty;
      return matchQuery && matchMuscle && matchEquip && matchDiff;
    });
  }, [query, selectedMuscle, selectedEquipment, selectedDifficulty]);

  const handleMuscleClick = useCallback((m: MuscleGroup) => {
    setSelectedMuscle((prev) => (prev === m ? null : m));
  }, []);

  const clearAll = useCallback(() => {
    setQuery("");
    setSelectedMuscle(null);
    setSelectedEquipment(null);
    setSelectedDifficulty(null);
  }, []);

  const hasFilters = selectedMuscle || selectedEquipment || selectedDifficulty || query;

  return (
    <>
      {/* ── Page wrapper with layered background ───────────────────────────── */}
      <div className="relative min-h-screen overflow-hidden">

        {/* Layer 1 — dark base gradient */}
        <div className="pointer-events-none absolute inset-0 -z-30 bg-gradient-to-br from-background via-background to-background" />

        {/* Layer 2 — subtle grid */}
        <div
          className="pointer-events-none absolute inset-0 -z-20 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(hsl(var(--primary)) 1px, transparent 1px),
              linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)
            `,
            backgroundSize: "48px 48px",
          }}
        />

        {/* Layer 3 — radial glow from top-left */}
        <div
          className="pointer-events-none absolute -z-10"
          style={{
            top: "-20%",
            left: "-10%",
            width: 700,
            height: 700,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, hsl(var(--primary)/0.14) 0%, transparent 70%)",
            filter: "blur(60px)",
          }}
        />

        {/* Layer 4 — secondary accent glow bottom-right */}
        <div
          className="pointer-events-none absolute -z-10"
          style={{
            bottom: "-15%",
            right: "-10%",
            width: 600,
            height: 600,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, hsl(var(--primary)/0.09) 0%, transparent 70%)",
            filter: "blur(80px)",
          }}
        />

        {/* Layer 5 — floating orbs (animated) */}
        {ORBS.map((orb, i) => (
          <motion.div
            key={i}
            className="pointer-events-none absolute -z-10 rounded-full"
            style={{
              width: orb.size,
              height: orb.size,
              top: orb.top,
              left: orb.left,
              right: orb.right,
              bottom: orb.bottom,
              background: `radial-gradient(circle, ${orb.color} 0%, transparent 70%)`,
              filter: "blur(40px)",
            }}
            animate={{
              scale: [1, 1.12, 1],
              opacity: [0.6, 1, 0.6],
            }}
            transition={{
              duration: 8 + i * 2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: orb.delay,
            }}
          />
        ))}

        {/* Layer 6 — large faint icon watermarks */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <Dumbbell className="absolute top-12 right-[12%] w-64 h-64 text-primary/[0.03] rotate-12" />
          <Activity className="absolute bottom-24 left-[8%] w-48 h-48 text-primary/[0.03] -rotate-6" />
          <Zap className="absolute top-[40%] right-[3%] w-32 h-32 text-primary/[0.04] rotate-3" />
        </div>

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <div className="relative max-w-7xl mx-auto pb-24">

          {/* Header */}
          <motion.div
            className="flex items-center gap-4 mb-10"
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={0}
          >
            <motion.div
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center shadow-xl shadow-primary/25"
              whileHover={{ scale: 1.08, rotate: -4 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <BookOpen className="w-8 h-8 text-primary-foreground" />
            </motion.div>
            <div>
              <h1 className="text-4xl font-heading font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-foreground/60 bg-clip-text">
                Exercise Library
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">
                <motion.span
                  className="text-primary font-semibold"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                >
                  {exercises.length} exercises
                </motion.span>
                {" "}· Click a muscle on the body map or search below
              </p>
            </div>
          </motion.div>

          {/* Two-column layout */}
          <div className="flex flex-col md:flex-row gap-6">

            {/* ── Left: Body Map + Filters ───────────────────────────────── */}
            <AnimatePresence mode="wait">
              {isSidebarVisible && (
                <motion.aside
                  className="md:w-72 shrink-0 space-y-4"
                  variants={sidebarVariants}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, x: -30, width: 0, overflow: 'hidden', transition: { duration: 0.3 } }}
                >
                  {/* Body Map card */}
                  <motion.div
                    id="body-map-card"
                    className="relative rounded-3xl p-5 shadow-2xl overflow-hidden"
                    style={{
                      background:
                        "linear-gradient(145deg, hsl(var(--card)/0.85) 0%, hsl(var(--primary)/0.06) 100%)",
                      border: "1px solid hsl(var(--primary)/0.18)",
                      backdropFilter: "blur(12px)",
                    }}
                    whileHover={{
                      borderColor: "hsl(var(--primary)/0.45)",
                      boxShadow: "0 0 32px hsl(var(--primary)/0.12)",
                    }}
                    transition={{ duration: 0.25 }}
                  >
                    {/* multi-layer background */}
                    <div className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/8 via-transparent to-primary/4" />
                    <div
                      className="pointer-events-none absolute inset-0 rounded-3xl opacity-30"
                      style={{
                        backgroundImage:
                          "radial-gradient(circle at 50% 30%, hsl(var(--primary)/0.18) 0%, transparent 55%)",
                      }}
                    />
                    {/* animated corner accent */}
                    <motion.div
                      className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full"
                      style={{
                        background:
                          "radial-gradient(circle, hsl(var(--primary)/0.18) 0%, transparent 70%)",
                        filter: "blur(16px)",
                      }}
                      animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0.9, 0.5] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    />

                    <p className="relative text-[11px] font-bold text-primary/70 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <motion.span
                        className="w-1.5 h-1.5 rounded-full bg-primary inline-block"
                        animate={{ scale: [1, 1.6, 1], opacity: [1, 0.4, 1] }}
                        transition={{ duration: 1.8, repeat: Infinity }}
                      />
                      Click a muscle to filter
                    </p>
                    <BodyMapSVG
                      activeMuscle={selectedMuscle}
                      onMuscleClick={handleMuscleClick}
                    />
                  </motion.div>

                  {/* Filters — desktop always visible */}
                  <motion.div
                    id="filters-panel"
                    className="hidden md:block relative bg-card/60 backdrop-blur-sm border border-border/60 rounded-3xl p-5 shadow-xl overflow-hidden"
                    variants={fadeUp}
                    initial="hidden"
                    animate="show"
                    custom={2}
                    whileHover={{ borderColor: "hsl(var(--primary)/0.3)" }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/4 via-transparent to-transparent" />
                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-4 flex items-center gap-2">
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Filters
                    </p>
                    <ExerciseFilters
                      selectedMuscle={selectedMuscle}
                      selectedEquipment={selectedEquipment}
                      selectedDifficulty={selectedDifficulty}
                      onMuscleChange={setSelectedMuscle}
                      onEquipmentChange={setSelectedEquipment}
                      onDifficultyChange={setSelectedDifficulty}
                    />
                  </motion.div>
                </motion.aside>
              )}
            </AnimatePresence>

            {/* ── Right: Search + Grid ────────────────────────────────────── */}
            <motion.div
              className="flex-1 min-w-0"
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={1}
            >
              {/* Search + mobile filter toggle */}
              <div className="flex gap-2 mb-5">
                <motion.div whileTap={{ scale: 0.94 }}>
                  <Button
                    variant="outline"
                    size="icon"
                    className="hidden md:flex h-11 w-11 rounded-xl border-border/60 bg-card/60 backdrop-blur-sm"
                    onClick={() => setIsSidebarVisible(!isSidebarVisible)}
                    title={isSidebarVisible ? "Hide Menu" : "Show Menu"}
                  >
                    {isSidebarVisible ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
                  </Button>
                </motion.div>
                <div id="search-bar" className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search exercises…"
                    className="pl-10 bg-card/60 backdrop-blur-sm border-border/60 pr-9 h-11 rounded-xl focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <AnimatePresence>
                    {query && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        onClick={() => setQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="w-3.5 h-3.5" />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                <motion.div whileTap={{ scale: 0.94 }}>
                  <Button
                    variant="outline"
                    size="icon"
                    className="md:hidden h-11 w-11 rounded-xl border-border/60 bg-card/60 backdrop-blur-sm"
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </Button>
                </motion.div>
              </div>

              {/* Mobile filters panel */}
              <AnimatePresence>
                {showFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="md:hidden overflow-hidden mb-5"
                  >
                    <div className="bg-card/60 backdrop-blur-sm border border-border/60 rounded-2xl p-4">
                      <ExerciseFilters
                        selectedMuscle={selectedMuscle}
                        selectedEquipment={selectedEquipment}
                        selectedDifficulty={selectedDifficulty}
                        onMuscleChange={setSelectedMuscle}
                        onEquipmentChange={setSelectedEquipment}
                        onDifficultyChange={setSelectedDifficulty}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Result count + clear */}
              <motion.div
                className="flex items-center justify-between mb-5"
                layout
              >
                <p className="text-sm text-muted-foreground">
                  {filtered.length === exercises.length ? (
                    <span>All <span className="text-foreground font-semibold">{exercises.length}</span> exercises</span>
                  ) : (
                    <span>
                      <span className="text-primary font-semibold">{filtered.length}</span>
                      {" "}<span className="text-foreground/60">of</span>{" "}
                      <span className="font-semibold">{exercises.length}</span> exercises
                    </span>
                  )}
                  {selectedMuscle && (
                    <motion.span
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="ml-2 font-semibold text-primary capitalize"
                    >
                      · {selectedMuscle}
                    </motion.span>
                  )}
                </p>

                <AnimatePresence>
                  {hasFilters && (
                    <motion.button
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      onClick={clearAll}
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                    >
                      <X className="w-3 h-3" /> Clear filters
                    </motion.button>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Exercise grid */}
              <AnimatePresence mode="wait">
                {filtered.length > 0 ? (
                  <motion.div
                    id="exercise-grid"
                    key="grid"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                  >
                    {filtered.map((ex, i) => (
                      <motion.div
                        key={ex.id}
                        variants={cardVariants}
                        initial="hidden"
                        animate="show"
                        exit="exit"
                        custom={i}
                        layout
                        whileHover={{ y: -3, transition: { duration: 0.18 } }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <ExerciseCard
                          exercise={ex}
                          onClick={() => setSelectedExercise(ex)}
                        />

                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    className="py-24 text-center border-2 border-dashed border-border/50 rounded-3xl bg-card/30 backdrop-blur-sm space-y-4"
                  >
                    <motion.div
                      animate={{ rotate: [0, -10, 10, -10, 0] }}
                      transition={{ duration: 0.6, delay: 0.2 }}
                    >
                      <Search className="w-14 h-14 mx-auto text-muted-foreground/20" />
                    </motion.div>
                    <p className="text-muted-foreground font-semibold text-base">No exercises found</p>
                    <p className="text-sm text-muted-foreground/60">Try adjusting your filters or search term</p>
                    <motion.div whileTap={{ scale: 0.96 }}>
                      <Button variant="outline" size="sm" onClick={clearAll} className="mt-2">
                        Reset filters
                      </Button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      </div>

      {/* ── Exercise Detail Modal ───────────────────────────────────────────── */}
      {poseExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={(e) => { if (e.target === e.currentTarget) setPoseExercise(null); }}>
          <div className="relative bg-card border border-border rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-slide-up">
            <button
              onClick={() => setPoseExercise(null)}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-secondary/80 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4 text-foreground">{poseExercise.name} - AI Camera</h2>
              <PoseEstimator defaultExercise={(() => {
                const name = poseExercise.id.toLowerCase();
                if (name.includes("squat")) return "squat";
                if (name.includes("pushup")) return "pushup";
                if (name.includes("curl")) return "bicep_curl";
                if (name.includes("lunge")) return "lunge";
                return "squat";
              })()} onClose={() => setPoseExercise(null)} />
            </div>
          </div>
        </div>
      )}
      <AnimatePresence>
        {selectedExercise && (
          <ExerciseModal
            exercise={selectedExercise}
            onClose={() => setSelectedExercise(null)}
            inList={workoutList.some((e) => e.id === selectedExercise.id)}
            onAddToList={() => addToList(selectedExercise)}
            onRemoveFromList={() => removeFromList(selectedExercise.id)}
          />
        )}
      </AnimatePresence>

      {/* ── Floating "My Workout" confirm bar ───────────────────────────────── */}
      <AnimatePresence>
        {workoutList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl"
          >
            <div className="bg-card/95 backdrop-blur-xl border border-primary/30 rounded-2xl shadow-2xl shadow-primary/10 p-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                    <ListChecks className="w-4.5 h-4.5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground leading-tight">
                      {workoutList.length} exercise{workoutList.length !== 1 ? "s" : ""} selected
                    </p>
                    <p className="text-xs text-muted-foreground">Keep browsing or confirm to add them all</p>
                  </div>
                </div>
                <button
                  onClick={clearList}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors shrink-0"
                >
                  Clear
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3 max-h-24 overflow-y-auto">
                {workoutList.map((ex) => (
                  <span
                    key={ex.id}
                    className="inline-flex items-center gap-1 text-xs bg-secondary/60 border border-border rounded-full pl-2.5 pr-1 py-1"
                  >
                    {ex.name}
                    <button
                      onClick={() => removeFromList(ex.id)}
                      className="w-4 h-4 rounded-full hover:bg-destructive/20 hover:text-destructive flex items-center justify-center transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <Button onClick={confirmList} className="w-full gap-2">
                Confirm & Add to Training
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
