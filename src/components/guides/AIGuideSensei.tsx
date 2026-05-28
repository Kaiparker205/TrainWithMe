"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Sparkles, Loader2, BookOpen, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface AIGuideSenseiProps {
  guideTitle: string;
}

export function AIGuideSensei({ guideTitle }: AIGuideSenseiProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "summarize_guide",
            prompt: guideTitle,
          }),
        });
        const data = await res.json();
        setSummary(data.result);
      } catch (error) {
        console.error("Failed to fetch AI guide summary:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [guideTitle]);

  return (
    <Card className="bg-indigo-950 border-indigo-500/30 overflow-hidden shadow-2xl relative">
      <div className="absolute -top-4 -right-4 p-8 opacity-10 pointer-events-none">
        <GraduationCap className="w-40 h-40 text-indigo-400 rotate-12" />
      </div>
      <CardHeader className="border-b border-indigo-500/20 bg-indigo-500/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
             <BookOpen className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <CardTitle className="text-sm font-heading font-bold text-indigo-300 uppercase tracking-widest">AI Sensei Briefing</CardTitle>
            <p className="text-[10px] text-indigo-400/60 uppercase tracking-[0.2em] font-bold italic">Tactical Knowledge Summary</p>
          </div>
          <Sparkles className="ml-auto w-4 h-4 text-indigo-400 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-6 pb-6 space-y-4 relative z-10">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div 
               key="loading"
               initial={{ opacity: 0 }} 
               animate={{ opacity: 1 }} 
               className="flex flex-col items-center justify-center py-6 gap-3"
            >
               <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
               <p className="text-[10px] text-indigo-400/40 uppercase font-bold tracking-widest">Absorbing data...</p>
            </motion.div>
          ) : (
            <motion.div 
              key="content"
              initial={{ opacity: 0, x: -10 }} 
              animate={{ opacity: 1, x: 0 }}
              className="space-y-4"
            >
               <div className="prose prose-sm prose-invert max-w-none prose-p:text-slate-300 text-xs">
                  <ReactMarkdown>{summary}</ReactMarkdown>
               </div>
               <div className="flex items-center gap-2 text-[9px] text-indigo-400/60 font-bold uppercase tracking-tighter">
                  <ChevronRight className="w-3 h-3" />
                  Read full guide for deep mastery
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
