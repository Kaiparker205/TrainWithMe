"use client";

import { useState, useEffect } from "react";
import { Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

interface AIDashboardDirectiveProps {
  userData: any;
}

export function AIDashboardDirective({ userData }: AIDashboardDirectiveProps) {
  const [directive, setDirective] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDirective = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "smart_directive",
            clientData: userData,
          }),
        });
        const data = await res.json();
        setDirective(data.result);
      } catch (error) {
        console.error("Failed to fetch AI directive:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDirective();
  }, []);

  if (loading) return (
     <div className="flex items-center gap-2 px-4 py-2 bg-muted/30 rounded-full w-fit">
        <Loader2 className="w-3 h-3 animate-spin text-primary" />
        <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Calculating next step...</span>
     </div>
  );

  if (!directive) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="group flex items-center gap-3 px-4 py-2.5 bg-primary/10 border border-primary/20 rounded-full w-fit hover:bg-primary/15 transition-all cursor-pointer shadow-sm"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
        <span className="text-xs font-bold text-primary tracking-tight">{directive}</span>
      </div>
      <ArrowRight className="w-3 h-3 text-primary/50 group-hover:translate-x-1 transition-transform" />
    </motion.div>
  );
}
