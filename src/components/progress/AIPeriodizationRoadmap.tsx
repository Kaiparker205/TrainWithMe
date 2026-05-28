"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RoadmapIcon, Milestone, ShieldCheck, Loader2, Footprints, Zap } from "lucide-react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface AIPeriodizationRoadmapProps {
  userHistory: any;
}

export function AIPeriodizationRoadmap({ userHistory }: AIPeriodizationRoadmapProps) {
  const [roadmap, setRoadmap] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRoadmap = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "generate_roadmap",
            clientData: userHistory,
          }),
        });
        const data = await res.json();
        setRoadmap(data.result);
      } catch (error) {
        console.error("Failed to fetch AI roadmap:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRoadmap();
  }, []);

  return (
    <Card className="bg-gradient-to-br from-indigo-500/10 to-blue-500/10 border-indigo-500/20 shadow-xl overflow-hidden relative">
      <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
        <Footprints className="w-48 h-48 text-indigo-500 -rotate-12" />
      </div>
      <CardHeader className="border-b border-indigo-500/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
             <Zap className="w-6 h-6 text-indigo-500" />
          </div>
          <div>
            <CardTitle className="text-xl font-heading font-bold text-indigo-400">AI STRATEGIC ROADMAP</CardTitle>
            <p className="text-[10px] text-indigo-400/60 uppercase tracking-[0.2em] font-bold">12-Week Strategic Periodization</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 relative z-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
             <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
             <p className="text-xs text-indigo-500/50 uppercase tracking-widest font-bold">Decoding genetic trajectory...</p>
          </div>
        ) : (
          <div className="space-y-6">
             <div className="prose prose-sm prose-indigo max-w-none prose-p:text-slate-300">
               <ReactMarkdown>{roadmap}</ReactMarkdown>
             </div>
             
             <div className="mt-4 flex gap-4 overflow-x-auto pb-4">
               {[1, 2, 3].map((i) => (
                 <div key={i} className="flex-1 min-w-[120px] p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/10 text-center">
                    <p className="text-[10px] uppercase font-bold text-indigo-500/40">Step {i}</p>
                    <p className="text-xs font-bold text-indigo-400">Week {i*4-3}-{i*4}</p>
                 </div>
               ))}
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
