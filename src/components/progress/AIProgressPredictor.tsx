"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, Calendar, Loader2, Target } from "lucide-react";
import { motion } from "framer-motion";

interface AIProgressPredictorProps {
  progressData: any[];
}

export function AIProgressPredictor({ progressData }: AIProgressPredictorProps) {
  const [prediction, setPrediction] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!progressData || progressData.length < 3) {
      setLoading(false);
      return;
    }

    const fetchPrediction = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "predict_progress",
            clientData: progressData.slice(0, 30),
          }),
        });
        const data = await res.json();
        setPrediction(data.result);
      } catch (error) {
        console.error("Failed to fetch AI prediction:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPrediction();
  }, [progressData]);

  if (!loading && !prediction) return null;

  return (
    <Card className="bg-gradient-to-br from-indigo-500/10 to-blue-500/10 border-indigo-500/20 shadow-md border-l-4 border-l-indigo-500">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
           <Calendar className="w-6 h-6 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
             <Target className="w-3 h-3 text-indigo-500" />
             <p className="text-[10px] uppercase tracking-widest font-bold text-indigo-600">AI Goal Projection</p>
          </div>
          {loading ? (
             <div className="flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin text-indigo-500" />
                <span className="text-xs text-muted-foreground italic">Analyzing trajectory...</span>
             </div>
          ) : (
             <p className="text-sm text-foreground/90 font-medium leading-normal">
                {prediction}
             </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
