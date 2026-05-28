"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Sparkles, Loader2, Calendar, Target } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface AIAchievementForecastProps {
  progressData: any;
}

export function AIAchievementForecast({ progressData }: AIAchievementForecastProps) {
  const [forecast, setForecast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchForecast = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "forecast_achievement",
            clientData: progressData,
          }),
        });
        const data = await res.json();
        setForecast(data.result);
      } catch (error) {
        console.error("Failed to fetch AI achievement forecast:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchForecast();
  }, []);

  return (
    <Card className="bg-amber-500/5 border-amber-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
        <Calendar className="w-32 h-32 text-amber-500" />
      </div>
      <CardHeader className="pb-3 border-b border-amber-500/10 bg-amber-500/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center border border-amber-500/30">
             <Target className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <CardTitle className="text-sm font-heading font-bold text-amber-600 uppercase tracking-[0.2em]">Milestone Master</CardTitle>
            <p className="text-[10px] text-amber-600/60 uppercase tracking-[0.2em] font-bold">Predicting Future Glory</p>
          </div>
          <Sparkles className="ml-auto w-4 h-4 text-amber-500 animate-bounce" />
        </div>
      </CardHeader>
      <CardContent className="pt-6 relative z-10">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div 
               key="loading"
               initial={{ opacity: 0 }} 
               animate={{ opacity: 1 }} 
               className="flex flex-col items-center justify-center py-6 gap-3"
            >
               <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
               <p className="text-[10px] text-amber-500/40 uppercase font-bold tracking-widest">Simulating career path...</p>
            </motion.div>
          ) : (
            <motion.div 
              key="content"
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
               <div className="prose prose-sm prose-amber max-w-none prose-p:text-slate-100 font-medium italic border-l-4 border-amber-500/30 pl-4">
                  <ReactMarkdown>{forecast}</ReactMarkdown>
               </div>
               <div className="flex items-center gap-2 text-[10px] text-amber-600 font-bold uppercase tracking-tight">
                  <Trophy className="w-3 h-3" />
                  Upcoming Unlocks Detected
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
