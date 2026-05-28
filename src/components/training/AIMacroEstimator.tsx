"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, Zap } from "lucide-react";
import { toast } from "sonner";

interface AIMacroEstimatorProps {
  mealName: string;
  onEstimate: (data: { calories: number; protein: number; carbs: number; fats: number }) => void;
}

export function AIMacroEstimator({ mealName, onEstimate }: AIMacroEstimatorProps) {
  const [loading, setLoading] = useState(false);

  const handleEstimate = async () => {
    if (!mealName.trim()) {
      toast.error("Please enter a meal name first");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "estimate_macros",
          prompt: mealName,
        }),
      });
      const data = await res.json();
      
      // Try to parse the JSON from the AI response
      try {
        const result = JSON.parse(data.result);
        onEstimate(result);
        toast.success("AI Macros applied!");
      } catch (e) {
        console.error("AI returned malformed JSON:", data.result);
        toast.error("AI had trouble calculating this meal. Try being more specific.");
      }
    } catch (error) {
      console.error("Macro estimation failed:", error);
      toast.error("Failed to estimate macros");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button 
      variant="ghost" 
      size="sm" 
      className="h-7 px-2 text-[10px] text-emerald-600 border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10"
      onClick={handleEstimate}
      disabled={loading}
    >
      {loading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
      AI Estimate
    </Button>
  );
}
