"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sparkles, ArrowRight, Loader2, Target, Calendar, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

export function AIHeroPredictor() {
  const [goal, setGoal] = useState("");
  const [prediction, setPrediction] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handlePredict = async () => {
    if (!goal.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "predict_transformation",
          prompt: goal,
        }),
      });
      const data = await res.json();
      setPrediction(data.result);
    } catch (error) {
      console.error("Prediction failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8">
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <button className="flex items-center gap-2 group">
            <span className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 group-hover:bg-primary/20 transition-all">
               <Sparkles className="w-5 h-5 text-primary" />
            </span>
            <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors underline underline-offset-4 decoration-primary/30">
               Predict your 12-week transformation with AI
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-xl bg-card/95 backdrop-blur-xl border-border/50 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-3xl font-heading font-bold flex items-center gap-3">
              <Target className="w-8 h-8 text-primary" />
              Your AI Blueprint
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 pt-4">
            <div className="space-y-3">
               <p className="text-sm text-muted-foreground">What is your ultimate fitness goal? (e.g., "Lose 10kg of fat and build lean muscle")</p>
               <div className="flex gap-2">
                 <Input 
                   value={goal} 
                   onChange={(e) => setGoal(e.target.value)} 
                   placeholder="Enter your goal..."
                   className="h-12 bg-muted/50"
                 />
                 <Button 
                   onClick={handlePredict} 
                   disabled={loading || !goal.trim()} 
                   className="h-12 px-6"
                 >
                   {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Calculate"}
                 </Button>
               </div>
            </div>

            <AnimatePresence>
              {prediction && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-secondary/40 rounded-2xl p-6 border border-primary/10 space-y-4"
                >
                  <div className="prose prose-sm prose-invert max-w-none">
                    <ReactMarkdown>{prediction}</ReactMarkdown>
                  </div>
                  <div className="pt-4 border-t border-primary/10 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-primary font-bold uppercase tracking-widest">
                       <CheckCircle2 className="w-4 h-4" />
                       Success Probability: High
                    </div>
                    <Button variant="link" className="text-foreground p-0 h-auto group font-bold">
                       Let's Start <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!prediction && !loading && (
              <div className="grid grid-cols-3 gap-4 py-4">
                {[
                  { icon: Target, text: "Precision" },
                  { icon: Calendar, text: "12 Weeks" },
                  { icon: Sparkles, text: "AI-Led" }
                ].map((item, i) => (
                  <div key={i} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/30 border border-border/50">
                    <item.icon className="w-6 h-6 text-primary" />
                    <span className="text-[10px] font-bold uppercase tracking-tighter">{item.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
