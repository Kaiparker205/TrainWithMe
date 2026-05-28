"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, ClipboardCheck, TrendingDown, Target, BrainCircuit } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface AIClientAnalysisProps {
  clientId: string;
  clientData: any;
}

export function AIClientAnalysis({ clientId, clientData }: AIClientAnalysisProps) {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const runAnalysis = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "analyze_client",
          clientId,
          clientData: {
            fitnessLevel: clientData?.fitnessLevel,
            recentWorkouts: clientData?.recentWorkouts,
            recentNutrition: clientData?.recentNutrition,
            progress: clientData?.progress,
            currentPlan: clientData?.currentPlan,
          },
        }),
      });
      const data = await res.json();
      setAnalysis(data.result);
    } catch (error) {
      console.error("AI Analysis failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-emerald-500/20 bg-emerald-500/[0.02] shadow-lg overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between border-b border-emerald-500/10 py-4">
        <div>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-500" />
            AI Coach Insights
          </CardTitle>
          <CardDescription>
            Automated analysis of client performance and adherence
          </CardDescription>
        </div>
        {!analysis && !loading && (
          <Button 
            onClick={runAnalysis} 
            variant="outline" 
            size="sm" 
            className="border-emerald-500/50 text-emerald-600 hover:bg-emerald-50"
          >
            Run Client Analysis
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-sm text-muted-foreground animate-pulse">Analyzing logs, biometric data, and adherence patterns...</p>
          </div>
        ) : analysis ? (
          <div className="space-y-4">
            <div className="prose prose-sm max-w-none prose-emerald">
              <ReactMarkdown>{analysis}</ReactMarkdown>
            </div>
            <div className="pt-4 border-t border-emerald-500/10 flex justify-end">
              <Button 
                onClick={() => setAnalysis(null)} 
                variant="ghost" 
                size="sm" 
                className="text-[10px] uppercase tracking-wider"
              >
                Clear Analysis
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-3">
             <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                <BrainCircuit className="w-6 h-6 text-emerald-600" />
             </div>
             <div className="space-y-1">
                <p className="text-sm font-medium">Ready for deep dive?</p>
                <p className="text-xs text-muted-foreground max-w-[250px]">Get an instant summary of how your client is tracking against their goals.</p>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
