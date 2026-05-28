"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCw, Sparkles, Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface AIPlanRecalibrationProps {
  userData: any;
}

export function AIPlanRecalibration({ userData }: AIPlanRecalibrationProps) {
  const [re校Recommendation, setRecommendation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const startRecalibration = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "plan_recalibrate",
          clientData: userData,
        }),
      });
      const data = await res.json();
      setRecommendation(data.result);
      toast.success("Strategic Pivot Calculated.");
    } catch (error) {
      console.error("Failed to fetch AI plan recalibration:", error);
      toast.error("Recalibration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-orange-500/5 border-orange-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <RotateCcw className="w-24 h-24 text-orange-500" />
      </div>
      <CardHeader className="pb-3 border-b border-orange-500/10 bg-orange-500/5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-orange-600" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-orange-700">AI Plan Recalibration</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-orange-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {re校Recommendation ? (
          <div className="space-y-4">
             <p className="text-sm text-orange-900/80 leading-relaxed italic font-medium">
               "{re校Recommendation}"
             </p>
             <Button 
                variant="destructive" 
                size="sm" 
                className="w-full bg-orange-600 text-white font-bold uppercase hover:bg-orange-700"
                onClick={() => {
                    toast.info("Plan data reset. System recalibrating...");
                    setRecommendation(null);
                }}
             >
                Confirm Strategic Pivot & Reset Plan
             </Button>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-xs text-muted-foreground">
               Current strategy not matching your biological response? Trigger an AI Recalibration to calculate a new tactical pivot.
             </p>
             <Button 
                variant="outline" 
                size="sm" 
                className="w-full border-orange-500/50 text-orange-700 hover:bg-orange-500/10"
                onClick={startRecalibration}
                disabled={loading}
             >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                Analyze Strategic Pivot
             </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
