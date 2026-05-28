"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Sparkles, Loader2, Target, Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIPartnerIntelligenceProps {
  userData: any;
}

export function AIPartnerIntelligence({ userData }: AIPartnerIntelligenceProps) {
  const [advice, setAdvice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdvice = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "partner_matchmaker",
            clientData: userData,
          }),
        });
        const data = await res.json();
        setAdvice(data.result);
      } catch (error) {
        console.error("Failed to fetch AI partner advice:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAdvice();
  }, []);

  return (
    <Card className="bg-rose-500/5 border-rose-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Users className="w-24 h-24 text-rose-500" />
      </div>
      <CardHeader className="pb-3 border-b border-rose-500/10 bg-rose-500/5">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-rose-500 animate-pulse" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-rose-600">AI Social Scout</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-rose-500" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-rose-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Scanning the brotherhood...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-rose-900/80 leading-relaxed italic font-medium">
               "{advice}"
             </p>
             <div className="flex items-center gap-2 text-[10px] text-rose-600 font-bold uppercase">
                <Target className="w-3 h-3" />
                Strategic Bonding Recommended
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
