"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Sword, Target, Loader2, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

interface AICompetitionInsightProps {
  boardData: any[];
  currentUser: any;
}

export function AICompetitionInsight({ boardData, currentUser }: AICompetitionInsightProps) {
  const [insight, setInsight] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!boardData || boardData.length === 0) {
      setLoading(false);
      return;
    }

    const fetchInsight = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "competition_insight",
            clientData: { board: boardData.slice(0, 10), user: currentUser },
          }),
        });
        const data = await res.json();
        setInsight(data.result);
      } catch (error) {
        console.error("Failed to fetch AI competition insight:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchInsight();
  }, [boardData]);

  if (!loading && !insight) return null;

  return (
    <Card className="bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-500/20 shadow-lg border-l-4 border-l-red-500">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center shrink-0 border border-red-500/30">
           <Sword className="w-6 h-6 text-red-600 animate-bounce" style={{ animationDuration: '3s' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
             <Target className="w-3 h-3 text-red-500" />
             <p className="text-[10px] uppercase tracking-widest font-bold text-red-600">AI Rivalry Scan</p>
          </div>
          {loading ? (
             <div className="flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin text-red-500" />
                <span className="text-xs text-muted-foreground italic">Analyzing the competition...</span>
             </div>
          ) : (
             <p className="text-sm text-foreground/90 font-medium leading-tight italic">
                "{insight}"
             </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
