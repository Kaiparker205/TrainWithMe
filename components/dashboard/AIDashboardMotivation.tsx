"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Zap, Flame, Target, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIDashboardMotivationProps {
  userStats: {
    xp: number;
    level: number;
    streak: number;
    name: string;
  };
}

export function AIDashboardMotivation({ userStats }: AIDashboardMotivationProps) {
  const [motivation, setMotivation] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMotivation = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "daily_motivation",
            clientData: userStats,
          }),
        });
        const data = await res.json();
        setMotivation(data.result);
      } catch (error) {
        console.error("Failed to fetch AI motivation:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMotivation();
  }, []);

  return (
    <Card className="bg-gradient-to-r from-emerald-500/10 via-primary/5 to-cyan-500/10 border-emerald-500/20 overflow-hidden relative">
      <div className="absolute top-0 right-0 p-2 opacity-10">
        <Sparkles className="w-12 h-12 text-emerald-500" />
      </div>
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
             <Zap className="w-5 h-5 text-emerald-600 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-emerald-600/70 mb-1">AI Daily Directive</p>
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 h-6"
                >
                  <Loader2 className="w-3 h-3 animate-spin text-emerald-500" />
                  <span className="text-xs text-muted-foreground italic">Calibrating motivation sensors...</span>
                </motion.div>
              ) : (
                <motion.p 
                  key="content"
                  initial={{ opacity: 0, y: 5 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="text-sm font-medium leading-tight text-foreground/90 italic"
                >
                  "{motivation || "You're doing great, keep going!"}"
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
