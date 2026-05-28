"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";

interface AICoachDraftProps {
  clientContext: any;
  onSelectDraft: (text: string) => void;
}

export function AICoachDraft({ clientContext, onSelectDraft }: AICoachDraftProps) {
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  const generateDraft = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "coach_reply_draft",
          clientData: clientContext,
        }),
      });
      const data = await res.json();
      setDraft(data.result);
      toast.success("Draft generated!");
    } catch (error) {
      console.error("Failed to generate coach draft:", error);
      toast.error("Generation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Button 
        variant="outline" 
        size="sm" 
        onClick={generateDraft} 
        disabled={loading}
        className="border-primary/20 hover:border-primary/50 text-xs gap-2"
      >
        {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-primary" />}
        Generate Smart Reply
      </Button>

      {draft && (
        <div 
          className="p-3 rounded-lg bg-primary/5 border border-primary/20 cursor-pointer hover:bg-primary/10 transition-colors"
          onClick={() => onSelectDraft(draft)}
        >
          <div className="flex items-center gap-2 mb-1">
             <MessageSquarePlus className="w-3 h-3 text-primary" />
             <span className="text-[10px] font-bold uppercase tracking-tight text-primary">Suggested Response (Click to fill)</span>
          </div>
          <p className="text-xs text-muted-foreground italic leading-relaxed">
            "{draft}"
          </p>
        </div>
      )}
    </div>
  );
}
