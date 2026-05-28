"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Navigation, Sparkles, Loader2, Compass, Map as MapIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIMapIntelligenceProps {
  mapEntries: any;
}

export function AIMapIntelligence({ mapEntries }: AIMapIntelligenceProps) {
  const [advice, setAdvice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPathfinder = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "map_pathfinder",
            clientData: mapEntries,
          }),
        });
        const data = await res.json();
        setAdvice(data.result);
      } catch (error) {
        console.error("Failed to fetch AI map pathfinder:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPathfinder();
  }, []);

  return (
    <Card className="bg-emerald-500/5 border-emerald-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <MapIcon className="w-24 h-24 text-emerald-500" />
      </div>
      <CardHeader className="pb-3 border-b border-emerald-500/10 bg-emerald-500/5">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-emerald-600 animate-spin-slow" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-emerald-700">AI Strategic Pathfinder</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-emerald-500" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Triangulating terrain assets...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-emerald-900/80 leading-relaxed italic font-medium">
               "{advice}"
             </p>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-bold uppercase">
                   <Navigation className="w-3 h-3" />
                   Optimal Epicenter Identified
                </div>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
