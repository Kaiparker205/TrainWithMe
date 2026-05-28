"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, MessageSquare, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface AICommunityDigestProps {
  posts: any[];
}

export function AICommunityDigest({ posts }: AICommunityDigestProps) {
  const [digest, setDigest] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!posts || posts.length === 0) {
      setLoading(false);
      return;
    }

    const fetchDigest = async () => {
      try {
        const res = await fetch("/api/ai/coach/assistant", {
          method: "POST",
          body: JSON.stringify({
            action: "community_digest",
            clientData: posts.slice(0, 10).map(p => ({
              author: p.user?.profile?.name,
              content: p.content,
              zone: p.zone?.name
            })),
          }),
        });
        const data = await res.json();
        setDigest(data.result);
      } catch (error) {
        console.error("Failed to fetch AI digest:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDigest();
  }, [posts]);

  if (!loading && !digest) return null;

  return (
    <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/20 shadow-md">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-bold tracking-tight">AI Community Digest</h3>
        </div>
        {loading ? (
             <div className="flex items-center gap-2 py-4">
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                <span className="text-xs text-muted-foreground">Scanning recent discussions...</span>
             </div>
        ) : (
             <div className="prose prose-xs prose-blue max-w-none">
                <ReactMarkdown>{digest}</ReactMarkdown>
             </div>
        )}
      </CardContent>
    </Card>
  );
}
