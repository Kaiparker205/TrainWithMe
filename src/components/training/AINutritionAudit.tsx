"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Salad, Sparkles, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AINutritionAuditProps {
  logs: any[];
}

export function AINutritionAudit({ logs }: AINutritionAuditProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleAudit = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "nutrition_audit",
          clientData: logs,
        }),
      });
      const data = await res.json();
      setResult(data.result);
    } catch (error) {
      console.error("Metabolic audit failed:", error);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 overflow-hidden relative group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Salad className="w-16 h-16 text-emerald-500" />
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10">
            <Sparkles className="w-4 h-4 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-emerald-500">Metabolic Logic</h3>
            <p className="text-[10px] text-muted-foreground italic">Identify nutritional imbalances in real-time.</p>
          </div>
        </div>
        
        <Button 
          size="sm" 
          onClick={handleAudit} 
          disabled={analyzing || logs.length === 0}
          className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold uppercase h-8 px-4"
        >
          {analyzing ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <Activity className="w-3 h-3 mr-2" />}
          Audit Metabolic Intake
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {result ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3 relative z-10"
          >
            <div className="flex gap-2 p-3 rounded-xl bg-black/40 border border-emerald-500/10">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed text-emerald-100/90 font-medium">
                {result}
              </p>
            </div>
            <p className="text-[9px] text-emerald-600/70 font-bold uppercase tracking-tighter">
              Awaiting next meal cycle for recalibration...
            </p>
          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 border border-dashed border-emerald-500/10 rounded-xl opacity-40">
            <AlertTriangle className="w-6 h-6 mb-2 text-emerald-500" />
            <p className="text-[10px] font-bold text-center uppercase tracking-wider text-emerald-300">
              {logs.length === 0 ? "No metabolic data detected" : "Audit Pending Execution"}
            </p>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Activity({ className }: { className?: string }) {
  return (
    <svg 
      className={className} 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="3" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}
