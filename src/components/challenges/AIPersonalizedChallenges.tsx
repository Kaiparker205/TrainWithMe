"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Target, Loader2, Zap, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface AIPersonalizedChallengesProps {
  userHistory: any;
}

export function AIPersonalizedChallenges({ userHistory }: AIPersonalizedChallengesProps) {
  const [challenges, setChallenges] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChallenges = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "generate_challenges",
            clientData: userHistory,
          }),
        });
        const data = await res.json();
        setChallenges(data.result);
      } catch (error) {
        console.error("Failed to fetch AI challenges:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchChallenges();
  }, []);

  return (
    <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-500/20 shadow-xl relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Target className="w-32 h-32 text-amber-500" />
      </div>
      <CardHeader className="pb-3 border-b border-amber-500/10 bg-amber-500/5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
          <CardTitle className="text-lg font-heading font-bold">AI PERSONAL MISSIONS</CardTitle>
          <div className="ml-auto flex items-center gap-1.5 px-2 py-1 rounded-full bg-amber-500/20 border border-amber-500/30">
            <Zap className="w-3 h-3 text-amber-600 fill-current" />
            <span className="text-[10px] font-bold text-amber-700 uppercase">+150 XP</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4 pb-6">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-8 gap-3"
            >
              <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
              <p className="text-xs text-muted-foreground italic font-medium tracking-wide">Synthesizing personal objectives...</p>
            </motion.div>
          ) : (
            <motion.div 
              key="content"
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="prose prose-sm prose-amber max-w-none">
                <ReactMarkdown>{challenges}</ReactMarkdown>
              </div>
              <p className="text-[10px] text-muted-foreground italic mt-4 text-center">Complete these to unlock the "AI Disciple" achievement.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
