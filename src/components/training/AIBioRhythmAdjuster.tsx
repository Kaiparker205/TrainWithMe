"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CloudRain, Sun, Zap, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function AIBioRhythmAdjuster() {
  const [loading, setLoading] = useState(false);
  const [adjustment, setAdjustment] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  const energyStates = [
    { label: "Fresh", icon: Zap, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Normal", icon: Sun, color: "text-amber-400", bg: "bg-amber-500/10" },
    { label: "Exhausted", icon: CloudRain, color: "text-blue-400", bg: "bg-blue-500/10" },
  ];

  const getAdjustment = async (state: string) => {
    setLoading(true);
    setSelectedMood(state);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "bio_rhythm_adjust",
          prompt: state,
        }),
      });
      const data = await res.json();
      setAdjustment(data.result);
    } catch (error) {
      console.error("Bio-Rhythm sync failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-slate-900 border-indigo-500/20 shadow-xl overflow-hidden mb-6">
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/40">
                <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
             </div>
             <div>
                <h3 className="text-sm font-heading font-bold text-white uppercase tracking-wider">AI Bio-Sync</h3>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">How do you feel today?</p>
             </div>
          </div>

          <div className="flex gap-2">
             {energyStates.map((state) => (
               <Button
                  key={state.label}
                  variant="ghost"
                  size="sm"
                  onClick={() => getAdjustment(state.label)}
                  className={`flex flex-col h-auto py-2 px-3 gap-1 border border-transparent transition-all hover:bg-white/5 ${selectedMood === state.label ? "border-indigo-500/50 bg-indigo-500/10" : ""}`}
               >
                  <state.icon className={`w-4 h-4 ${state.color}`} />
                  <span className="text-[9px] uppercase font-bold text-muted-foreground">{state.label}</span>
               </Button>
             ))}
          </div>
        </div>

        <AnimatePresence>
          {(loading || adjustment) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-4 pt-4 border-t border-white/5"
            >
              {loading ? (
                <div className="flex items-center gap-2 py-2">
                   <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                   <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Calculating metabolic load...</p>
                </div>
              ) : (
                <div className="bg-indigo-500/5 rounded-lg p-3 border border-indigo-500/10 flex gap-3 items-start">
                   <AlertCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                   <p className="text-xs text-indigo-100 font-medium leading-relaxed italic">
                     "{adjustment}"
                   </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
