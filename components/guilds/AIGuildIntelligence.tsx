"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert, Sparkles, Loader2, Target, Users } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIGuildIntelligenceProps {
  guildData: any;
}

export function AIGuildIntelligence({ guildData }: AIGuildIntelligenceProps) {
  const [advice, setAdvice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStrategy = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "guild_strategy",
            clientData: guildData,
          }),
        });
        const data = await res.json();
        setAdvice(data.result);
      } catch (error) {
        console.error("Failed to fetch AI guild strategy:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStrategy();
  }, []);

  return (
    <Card className="bg-violet-500/5 border-violet-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Users className="w-24 h-24 text-violet-500" />
      </div>
      <CardHeader className="pb-3 border-b border-violet-500/10 bg-violet-500/5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-violet-600" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-violet-700">AI Collective Tactician</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-violet-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Calculating group dynamics...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-violet-900/80 leading-relaxed italic font-medium">
               "{advice}"
             </p>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-[10px] text-violet-600 font-bold uppercase">
                   <Target className="w-3 h-3" />
                   Strategy: Optimized for Expansion
                </div>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
