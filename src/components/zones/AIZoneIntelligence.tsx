"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Sparkles, Loader2, Compass, Home } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIZoneIntelligenceProps {
  userExperience: any;
}

export function AIZoneIntelligence({ userExperience }: AIZoneIntelligenceProps) {
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecommendation = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "recommend_zone",
            clientData: userExperience,
          }),
        });
        const data = await res.json();
        setRecommendation(data.result);
      } catch (error) {
        console.error("Failed to fetch AI zone rec:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRecommendation();
  }, []);

  return (
    <Card className="bg-emerald-500/5 border-emerald-500/20 shadow-lg relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <MapPin className="w-24 h-24 text-emerald-500" />
      </div>
      <CardHeader className="pb-3 border-b border-emerald-500/10">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-emerald-500 animate-spin-slow" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-emerald-600">AI Facility Advisor</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-emerald-500" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Triangulating gym nodes...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-emerald-900/80 leading-relaxed font-medium">
               "{recommendation}"
             </p>
             <div className="flex items-center gap-2 text-[10px] text-emerald-600 font-bold uppercase">
                <Home className="w-3 h-3" />
                Optimal match found in your area
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
