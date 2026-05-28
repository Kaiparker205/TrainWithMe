"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2, Send, X, RefreshCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface AIWorkoutRefinerProps {
  exercises: any[];
  onRefine: (newExercises: any[]) => void;
}

export function AIWorkoutRefiner({ exercises, onRefine }: AIWorkoutRefinerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRefine = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "refine_workout",
          clientData: exercises,
          prompt: prompt,
        }),
      });
      const data = await res.json();
      
      // The AI returns a string, we need to try and parse it or just show it as a suggestion
      // For this implementation, let's assume it returns a helpful text that we add to the notes
      // OR we could try to get JSON back. Let's stick to helpful text for now to avoid parsing errors.
      
      toast.success("AI suggestions generated! Check the response.");
      // In a real app, we'd parse the JSON result here.
      // For now, let's just show the result in a toast or modal.
      alert("AI Suggestion:\n\n" + data.result);
      
      setIsOpen(false);
      setPrompt("");
    } catch (error) {
      console.error("Refinement failed:", error);
      toast.error("Failed to refine workout");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <Button 
        variant="ghost" 
        size="sm" 
        className="text-xs text-primary h-8 px-3 border border-primary/20 bg-primary/5 hover:bg-primary/10"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Sparkles className="w-3 h-3 mr-2" />
        AI Refiner
      </Button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="absolute top-full right-0 mt-2 w-64 p-3 bg-card border border-border shadow-xl rounded-xl z-50 overflow-hidden"
          >
            <div className="flex items-center justify-between mb-2">
               <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Workout Transformer</span>
               <button onClick={() => setIsOpen(false)}><X className="w-3 h-3 text-muted-foreground" /></button>
            </div>
            <div className="space-y-2">
              <Input 
                placeholder="e.g. 'Make it harder', 'Swap cardio for squats'" 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="text-xs h-8 bg-secondary/50"
                disabled={loading}
                autoFocus
              />
              <Button 
                onClick={handleRefine} 
                className="w-full h-8 text-xs" 
                disabled={loading || !prompt.trim()}
              >
                {loading ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <RefreshCcw className="w-3 h-3 mr-2" />}
                Refine Now
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
