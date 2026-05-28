"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Sparkles, Loader2, BookMarked, BrainCircuit } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIGuideCurationProps {
  guidesList: any;
}

export function AIGuideCuration({ guidesList }: AIGuideCurationProps) {
  const [curriculum, setCurriculum] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCuration = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "guide_curation",
            clientData: guidesList,
          }),
        });
        const data = await res.json();
        setCurriculum(data.result);
      } catch (error) {
        console.error("Failed to fetch AI guide curation:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCuration();
  }, []);

  return (
    <Card className="bg-amber-500/5 border-amber-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <BrainCircuit className="w-24 h-24 text-amber-500" />
      </div>
      <CardHeader className="pb-3 border-b border-amber-500/10 bg-amber-500/5">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-amber-600" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-amber-700">AI Curriculum Curator</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-amber-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Mapping knowledge dependencies...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-amber-900/80 leading-relaxed italic font-medium">
               "{curriculum}"
             </p>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-[10px] text-amber-600 font-bold uppercase">
                   <BookMarked className="w-3 h-3" />
                   Learning Path Optimized
                </div>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
