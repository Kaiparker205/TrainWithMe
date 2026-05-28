"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Sparkles, Loader2, X, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface AIVoiceLoggerProps {
  onParsed: (exercises: any[]) => void;
}

export function AIVoiceLogger({ onParsed }: AIVoiceLoggerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const handleParse = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "voice_log_parse",
          prompt: text,
        }),
      });
      const data = await res.json();
      
      // Attempt to parse the JSON result from AI
      const jsonStr = data.result.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(jsonStr);
      
      onParsed(parsed);
      setText("");
      setIsOpen(false);
      toast.success("Workout data captured!");
    } catch (error) {
      console.error("AI log parse failed:", error);
      toast.error("Format unrecognized. Try simpler phrasing.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <Button 
        variant="outline" 
        size="sm" 
        onClick={() => setIsOpen(true)}
        className="bg-primary/5 border-primary/20 hover:bg-primary/10 text-xs gap-2"
      >
        <Mic className="w-3 h-3 text-primary animate-pulse" />
        Dictate Workout
      </Button>
    );
  }

  return (
    <div className="p-3 mb-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3 animate-in fade-in slide-in-from-top-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">Natural Language Logger</span>
        </div>
        <button onClick={() => setIsOpen(false)} className="text-muted-foreground hover:text-foreground">
          <X className="w-3 h-3" />
        </button>
      </div>
      
      <div className="flex gap-2">
        <Input 
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. 5x5 squats @ 120kg, then 3 sets of pullups"
          className="text-xs h-8 bg-background border-primary/10 focus-visible:ring-primary/20"
          onKeyDown={(e) => e.key === "Enter" && handleParse()}
        />
        <Button 
          size="sm" 
          className="h-8 px-3 text-[10px] font-bold uppercase"
          onClick={handleParse}
          disabled={loading || !text.trim()}
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 mr-1" />}
          Capture
        </Button>
      </div>
      <p className="text-[9px] text-muted-foreground">Type or use Voice-to-Text. We'll handle the structure.</p>
    </div>
  );
}
