"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Sparkles, Loader2, Target, Network } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIPlanIntelligenceProps {
  userData: any;
}

export function AIPlanIntelligence({ userData }: AIPlanIntelligenceProps) {
  const [advice, setAdvice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "plan_matchmaker",
            clientData: userData,
          }),
        });
        const data = await res.json();
        setAdvice(data.result);
      } catch (error) {
        console.error("Failed to fetch AI plan match:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMatch();
  }, []);

  return (
    <Card className="bg-indigo-500/5 border-indigo-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Network className="w-24 h-24 text-indigo-500" />
      </div>
      <CardHeader className="pb-3 border-b border-indigo-500/10 bg-indigo-500/5">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-indigo-600" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-indigo-700">AI Architectural Navigator</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-indigo-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Analyzing biomechanical requirements...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-indigo-900/80 leading-relaxed italic font-medium">
               "{advice}"
             </p>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-[10px] text-indigo-600 font-bold uppercase">
                   <BookOpen className="w-3 h-3" />
                   Optimal Program Blueprint Found
                </div>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
