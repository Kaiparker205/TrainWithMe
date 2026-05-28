"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert, Sparkles, Loader2, MessageSquare, Radio } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AITacticalBriefingProps {
  messages: any[];
}

export function AITacticalBriefing({ messages }: AITacticalBriefingProps) {
  const [brief, setBrief] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!messages || messages.length === 0) {
      setLoading(false);
      return;
    }

    const fetchBrief = async () => {
      try {
        const lastMessages = messages.slice(-5).map(m => m.content);
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "chat_tactical_brief",
            clientData: lastMessages,
          }),
        });
        const data = await res.json();
        setBrief(data.result);
      } catch (error) {
        console.error("Failed to fetch AI chat brief:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchBrief();
  }, [messages.length]);

  if (!brief && !loading) return null;

  return (
    <div className="px-4 py-2 bg-slate-500/5 border-b border-white/10 relative overflow-hidden backdrop-blur-md">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Radio className="w-16 h-16 text-slate-500" />
      </div>
      <div className="flex items-center gap-3">
        <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
        {loading ? (
             <div className="flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Intercepting Transmission...</p>
             </div>
        ) : (
            <div className="flex-1">
                <p className="text-[10px] text-emerald-500 uppercase font-black tracking-tighter mb-0.5">Mission Brief Incoming</p>
                <p className="text-xs text-secondary-foreground leading-tight italic font-medium">
                    "{brief}"
                </p>
            </div>
        )}
      </div>
    </div>
  );
}
