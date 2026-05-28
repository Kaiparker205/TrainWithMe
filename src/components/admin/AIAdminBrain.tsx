"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, Activity, ShieldAlert, Loader2, Network } from "lucide-react";
import { motion } from "framer-motion";

interface AIAdminBrainProps {
  platformStats: any;
}

export function AIAdminBrain({ platformStats }: AIAdminBrainProps) {
  const [neuralDigest, setNeuralDigest] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDigest = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "admin_neural_summary",
            clientData: platformStats,
          }),
        });
        const data = await res.json();
        setNeuralDigest(data.result);
      } catch (error) {
        console.error("Failed to fetch admin neural digest:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDigest();
  }, []);

  return (
    <Card className="bg-slate-950 border-cyan-500/30 overflow-hidden shadow-[0_0_40px_-15px_rgba(6,182,212,0.4)]">
      <CardHeader className="border-b border-cyan-500/10 bg-cyan-500/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center border border-cyan-500/40">
             <Brain className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <CardTitle className="text-lg font-heading font-bold text-cyan-400 tracking-tight uppercase italic">Neural Commander</CardTitle>
            <p className="text-[10px] text-cyan-400/60 uppercase tracking-[0.3em] font-bold">Platform Core Intelligence</p>
          </div>
          <Activity className="ml-auto w-4 h-4 text-cyan-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-6 pb-8 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-6">
             <Loader2 className="w-8 h-8 animate-spin text-cyan-500/50" />
             <p className="text-xs text-cyan-500/40 uppercase tracking-widest font-bold">Syncing neural nodes...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm font-medium text-cyan-100/90 leading-relaxed italic border-l-2 border-cyan-500/30 pl-4">
               "{neuralDigest}"
             </p>
             <div className="grid grid-cols-3 gap-2">
                {[
                   { label: "Sync", val: "99%", color: "text-emerald-400" },
                   { label: "Uptime", val: "24/7", color: "text-cyan-400" },
                   { label: "Hazards", val: "0", color: "text-emerald-400" }
                ].map((stat, i) => (
                   <div key={i} className="bg-cyan-500/5 rounded p-2 text-center border border-cyan-500/10">
                      <p className="text-[9px] uppercase font-bold text-cyan-500/40">{stat.label}</p>
                      <p className={`text-xs font-bold ${stat.color}`}>{stat.val}</p>
                   </div>
                ))}
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
