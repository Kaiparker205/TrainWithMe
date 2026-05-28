"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Sparkles, Loader2, BarChart3, Rocket } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIVipProjectionProps {
  userData: any;
}

export function AIVipProjection({ userData }: AIVipProjectionProps) {
  const [projection, setProjection] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjection = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "vip_projection",
            clientData: userData,
          }),
        });
        const data = await res.json();
        setProjection(data.result);
      } catch (error) {
        console.error("Failed to fetch AI VIP projection:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjection();
  }, []);

  return (
    <Card className="bg-yellow-500/5 border-yellow-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Rocket className="w-24 h-24 text-yellow-500" />
      </div>
      <CardHeader className="pb-3 border-b border-yellow-400/10 bg-yellow-400/5">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-yellow-600" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-yellow-700">AI Growth Projection</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-yellow-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-yellow-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Running Monte Carlo growth simulations...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-yellow-900/80 leading-relaxed italic font-medium">
               "{projection}"
             </p>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-[10px] text-yellow-600 font-bold uppercase">
                   <TrendingUp className="w-3 h-3" />
                   VIP Velocity: +200% XP Yield
                </div>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
