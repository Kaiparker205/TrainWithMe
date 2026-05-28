"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Crosshair, Sparkles, Loader2, ShieldCheck, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIZoneAuditProps {
  zoneData: any;
}

export function AIZoneAudit({ zoneData }: AIZoneAuditProps) {
  const [audit, setAudit] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAudit = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "zone_audit",
            prompt: JSON.stringify(zoneData),
          }),
        });
        const data = await res.json();
        setAudit(data.result);
      } catch (error) {
        console.error("Failed to fetch AI zone audit:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAudit();
  }, []);

  return (
    <Card className="bg-emerald-500/5 border-emerald-500/20 shadow-premium relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Crosshair className="w-24 h-24 text-emerald-500" />
      </div>
      <CardHeader className="pb-3 border-b border-emerald-500/10 bg-emerald-500/5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <CardTitle className="text-sm font-heading font-bold uppercase tracking-widest text-emerald-700">AI Tactical Audit</CardTitle>
          <Sparkles className="ml-auto w-4 h-4 text-emerald-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <div className="flex items-center gap-3 py-4">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
            <p className="text-xs text-muted-foreground animate-pulse">Scanning facility infrastructure...</p>
          </div>
        ) : (
          <div className="space-y-4">
             <p className="text-sm text-emerald-900/80 leading-relaxed italic font-medium">
               "{audit}"
             </p>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-bold uppercase">
                   <Zap className="w-3 h-3" />
                   Optimized for Volumetric Load
                </div>
             </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
