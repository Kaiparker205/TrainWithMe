"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Handshake, Sparkles, Loader2, Link2, Activity } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AICoachRapportProps {
  interactionData: any;
}

export function AICoachRapport({ interactionData }: AICoachRapportProps) {
  const [rapport, setRapport] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRapport = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "coach_rapport",
            clientData: interactionData,
          }),
        });
        const data = await res.json();
        setRapport(data.result);
      } catch (error) {
        console.error("Failed to fetch AI rapport:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRapport();
  }, []);

  return (
    <Card className="bg-sky-500/5 border-sky-500/20 shadow-lg relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Link2 className="w-24 h-24 text-sky-500" />
      </div>
      <CardHeader className="pb-3 border-b border-sky-500/10">
        <div className="flex items-center gap-2">
          <Handshake className="w-5 h-5 text-sky-500" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-sky-600">AI Relationship Scout</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-sky-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-4 pb-6">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-sky-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Analyzing neural rapport...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-sky-900/80 leading-relaxed font-medium italic border-l-2 border-sky-500/30 pl-4">
               "{rapport}"
             </p>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-[10px] text-sky-600 font-bold uppercase">
                   <Activity className="w-3 h-3" />
                   Sync: 98%
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-sky-600 font-bold uppercase">
                   <Link2 className="w-3 h-3" />
                   High Alignment
                </div>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
