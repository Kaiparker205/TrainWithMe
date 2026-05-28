"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Crown, Sparkles, Loader2, ShieldCheck, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface AIVipExecutiveSummaryProps {
  userData: any;
}

export function AIVipExecutiveSummary({ userData }: AIVipExecutiveSummaryProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "vip_executive_summary",
            clientData: userData,
          }),
        });
        const data = await res.json();
        setSummary(data.result);
      } catch (error) {
        console.error("Failed to fetch VIP summary:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  return (
    <Card className="bg-black/90 border-yellow-500/30 shadow-[0_0_50px_-12px_rgba(234,179,8,0.3)] relative overflow-hidden">
      <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
        <Crown className="w-48 h-48 text-yellow-400 rotate-12" />
      </div>
      <CardHeader className="border-b border-yellow-500/20 bg-gradient-to-r from-yellow-500/10 to-transparent">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-yellow-400/20 flex items-center justify-center border border-yellow-400/50">
             <ShieldCheck className="w-6 h-6 text-yellow-500" />
          </div>
          <div>
            <CardTitle className="text-xl font-heading font-bold text-yellow-500 tracking-tighter">EXECUTIVE FITNESS REPORT</CardTitle>
            <p className="text-[10px] text-yellow-500/70 uppercase tracking-[0.2em] font-bold">Confidential // VIP Tier Access</p>
          </div>
          <Sparkles className="ml-auto w-5 h-5 text-yellow-500 animate-pulse" />
        </div>
      </CardHeader>
      <CardContent className="pt-6 pb-8 space-y-6 relative z-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
             <Loader2 className="w-10 h-10 animate-spin text-yellow-500" />
             <p className="text-sm text-yellow-500/50 font-medium animate-pulse">Compiling strategic intelligence...</p>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="prose prose-sm prose-invert max-w-none prose-p:text-slate-300 prose-p:leading-relaxed"
          >
             <ReactMarkdown>{summary}</ReactMarkdown>
             
             <div className="mt-8 flex items-center gap-6 pt-6 border-t border-yellow-500/10">
                <div className="flex flex-col">
                   <span className="text-[10px] text-yellow-500/50 uppercase font-bold tracking-widest">Growth Trajectory</span>
                   <div className="flex items-center gap-2 text-yellow-500 font-bold">
                      <TrendingUp className="w-4 h-4" />
                      <span>Optimized</span>
                   </div>
                </div>
                <div className="flex flex-col">
                   <span className="text-[10px] text-yellow-500/50 uppercase font-bold tracking-widest">Market Standing</span>
                   <div className="flex items-center gap-2 text-yellow-500 font-bold">
                      <Sparkles className="w-4 h-4" />
                      <span>Elite Tier</span>
                   </div>
                </div>
             </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
