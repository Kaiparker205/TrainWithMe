"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface AIProfileBioProps {
  userData: any;
  onBioGenerated: (bio: string) => void;
}

export function AIProfileBio({ userData, onBioGenerated }: AIProfileBioProps) {
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "generate_bio",
          clientData: userData,
        }),
      });
      const data = await res.json();
      onBioGenerated(data.result);
      toast.success("AI Bio drafted!");
    } catch (error) {
      console.error("Bio generation failed:", error);
      toast.error("Failed to generate bio");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button 
      variant="outline" 
      size="sm" 
      className="h-8 text-[11px] font-bold border-primary/30 text-primary hover:bg-primary/5"
      onClick={handleGenerate}
      disabled={loading}
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Sparkles className="w-3.5 h-3.5 mr-1.5" />}
      DRAFT WITH AI
    </Button>
  );
}
