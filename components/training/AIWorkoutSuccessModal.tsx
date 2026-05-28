"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trophy, Zap, Star, Loader2, PartyPopper } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Confetti from "react-confetti";
import { useWindowSize } from "react-use";

interface AIWorkoutSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  workoutData: any;
}

export function AIWorkoutSuccessModal({ isOpen, onClose, workoutData }: AIWorkoutSuccessModalProps) {
  const [celebration, setCelebration] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { width, height } = useWindowSize();

  useEffect(() => {
    if (isOpen && workoutData) {
      const fetchCelebration = async () => {
        setLoading(true);
        try {
          const res = await fetch("/api/ai/coach/assistant", {
            method: "POST",
            body: JSON.stringify({
              action: "workout_celebration",
              clientData: workoutData,
            }),
          });
          const data = await res.json();
          setCelebration(data.result);
        } catch (error) {
          console.error("Celebration failed:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchCelebration();
    }
  }, [isOpen, workoutData]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md border-none bg-gradient-to-b from-yellow-400/20 to-card shadow-2xl overflow-hidden p-0">
        {isOpen && <Confetti width={width} height={height} recycle={false} numberOfPieces={200} gravity={0.1} colors={['#facc15', '#fbbf24', '#f59e0b', '#ffffff']} />}
        
        <div className="p-6 text-center space-y-6 relative z-10">
          <motion.div 
            initial={{ scale: 0, rotate: -20 }} 
            animate={{ scale: 1, rotate: 0 }}
            className="w-24 h-24 mx-auto rounded-full bg-yellow-400 flex items-center justify-center shadow-lg shadow-yellow-400/40"
          >
            <Trophy className="w-12 h-12 text-white" />
          </motion.div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold font-heading text-foreground">WORKOUT COMPLETE!</h2>
            <div className="flex items-center justify-center gap-4 py-2">
               <div className="flex items-center gap-1 text-yellow-500 font-bold">
                 <Zap className="w-4 h-4 fill-current" />
                 <span>+50 XP</span>
               </div>
               <div className="flex items-center gap-1 text-primary font-bold">
                 <Star className="w-4 h-4 fill-current" />
                 <span>LEVEL UP SOON</span>
               </div>
            </div>
          </div>

          <div className="bg-secondary/50 rounded-2xl p-4 border border-border/50">
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-4">
                <Loader2 className="w-6 h-6 animate-spin text-yellow-500" />
                <p className="text-xs text-muted-foreground italic">Your Coach is drafting a special word...</p>
              </div>
            ) : (
              <motion.p 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="text-sm font-medium italic text-foreground/80 leading-relaxed"
              >
                "{celebration}"
              </motion.p>
            )}
          </div>

          <Button 
            onClick={onClose} 
            className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-bold h-12 rounded-xl text-lg transition-transform active:scale-95"
          >
             <PartyPopper className="w-5 h-5 mr-2" />
             LFG!
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
