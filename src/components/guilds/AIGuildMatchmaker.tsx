"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Users, Loader2, Sparkles, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIGuildMatchmakerProps {
  userHistory: any;
}

export function AIGuildMatchmaker({ userHistory }: AIGuildMatchmakerProps) {
  const [match, setMatch] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "guild_matchmaker",
            clientData: userHistory,
          }),
        });
        const data = await res.json();
        setMatch(data.result);
      } catch (error) {
        console.error("Failed to fetch AI guild match:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMatch();
  }, []);

  return (
    <Card className="bg-gradient-to-br from-violet-500/10 to-indigo-500/10 border-violet-500/20 overflow-hidden relative shadow-lg">
      <div className="absolute top-0 right-0 p-2 opacity-5">
        <Shield className="w-16 h-16 text-violet-500" />
      </div>
      <CardContent className="p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-violet-500/20 flex items-center justify-center shrink-0 border border-violet-500/30">
           <Users className="w-6 h-6 text-violet-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
             <Sparkles className="w-3.5 h-3.5 text-violet-500" />
             <p className="text-[10px] uppercase tracking-widest font-bold text-violet-600">AI Squad Matchmaker</p>
          </div>
          {loading ? (
             <div className="flex items-center gap-2 h-6">
                <Loader2 className="w-3 h-3 animate-spin text-violet-500" />
                <span className="text-xs text-muted-foreground italic">Scanning squads available...</span>
             </div>
          ) : (
             <div className="space-y-1">
                <p className="text-sm font-medium text-foreground/90 leading-tight">
                  {match}
                </p>
                <p className="text-[10px] text-violet-500 font-bold uppercase tracking-tighter">Ready for your first event? +200 XP Bonus!</p>
             </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
