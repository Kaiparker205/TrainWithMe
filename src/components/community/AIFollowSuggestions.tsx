"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Loader2, UserPlus, UserCheck, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

interface Candidate {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  level: number | null;
  isCoach: boolean;
  fitnessLevel: string | null;
  sharedZones: string[];
}

interface Suggestion extends Candidate {
  reason: string;
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const e = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(e.error ?? res.statusText);
  }
  return res.json();
}

function initials(name: string) {
  return name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

export function AIFollowSuggestions() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  const follow = useMutation({
    mutationFn: (userId: string) => apiFetch<{ isFollowing: boolean }>(`/api/users/${userId}/follow`, { method: "POST" }),
    onSuccess: (data, userId) => {
      if (data.isFollowing) setFollowedIds((prev) => [...prev, userId]);
      else setFollowedIds((prev) => prev.filter((id) => id !== userId));
      qc.invalidateQueries({ queryKey: ["posts", "following"] });
    },
    onError: (e: Error) => toast({ title: t("community.somethingWentWrong", "Something went wrong"), description: e.message, variant: "destructive" }),
  });

  const loadSuggestions = async () => {
    setLoading(true);
    setSuggestions([]);
    try {
      const candidates = await apiFetch<Candidate[]>("/api/users/suggestions");
      if (candidates.length === 0) {
        setHasLoaded(true);
        return;
      }

      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "suggest_connections",
          clientData: candidates,
          prompt: `Here is a list of community members I don't follow yet (as JSON), each with their shared sport zones, fitness level and a short bio: ${JSON.stringify(candidates)}.
Pick the 5 most worth following for someone active in this fitness community — favor people who share zones, similar level, or coaches/experienced members with useful bios.
Reply with ONLY a JSON array (no markdown, no extra text) of objects shaped like {"id": "<their id from the list>", "reason": "<one short, friendly sentence on why to follow them>"}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI suggestion failed");

      let picks: { id: string; reason: string }[] = [];
      try {
        const cleaned = String(data.result ?? "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
        picks = JSON.parse(cleaned);
      } catch {
        // Fall back to a plain ranked list (no AI reasons) if parsing fails
        picks = candidates.slice(0, 5).map((c) => ({
          id: c.id,
          reason: c.sharedZones.length > 0
            ? `You're both active in ${c.sharedZones[0]}.`
            : c.isCoach ? "An experienced coach in the community." : "An active member of the community.",
        }));
      }

      const byId = new Map(candidates.map((c) => [c.id, c]));
      const merged = picks
        .map((p) => {
          const c = byId.get(p.id);
          return c ? { ...c, reason: p.reason } : null;
        })
        .filter((s): s is Suggestion => !!s);

      setSuggestions(merged.length > 0 ? merged : candidates.slice(0, 5).map((c) => ({ ...c, reason: "An active member of the community." })));
    } catch (e: any) {
      toast({ title: t("community.suggestionsLoadFailed", "Couldn't load suggestions"), description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && !hasLoaded) loadSuggestions();
  };

  return (
    <>
      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => handleOpenChange(true)}>
        <Sparkles className="w-4 h-4 text-blue-500" /> {t("community.discoverPeople", "Discover People")}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-500" /> {t("community.suggestedFollows", "Suggested People to Follow")}
            </DialogTitle>
            <DialogDescription>
              {t("community.suggestedFollowsDesc", "AI picks from the community based on shared sport zones, level and activity.")}
            </DialogDescription>
          </DialogHeader>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              <p className="text-sm">{t("community.findingPeople", "Finding people you might like to follow...")}</p>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-muted-foreground">
              <Users className="w-10 h-10 opacity-40" />
              <p className="text-sm">{t("community.noSuggestionsYet", "No new suggestions right now — you might already follow everyone active nearby.")}</p>
            </div>
          ) : (
            <div className="space-y-3 mt-2">
              {suggestions.map((s) => {
                const isFollowed = followedIds.includes(s.id);
                return (
                  <div key={s.id} className="flex items-start gap-3 p-3 rounded-xl border border-border bg-secondary/20">
                    <Avatar className="w-10 h-10 shrink-0">
                      <AvatarImage src={s.avatarUrl || undefined} />
                      <AvatarFallback>{initials(s.name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-semibold text-sm truncate">{s.name}</p>
                        {s.isCoach && <Badge variant="outline" className="text-[10px] py-0">Coach</Badge>}
                        {s.level != null && <Badge variant="outline" className="text-[10px] py-0">Lvl {s.level}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{s.reason}</p>
                      {s.sharedZones.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {s.sharedZones.slice(0, 3).map((z) => (
                            <Badge key={z} variant="secondary" className="text-[10px] py-0">{z}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant={isFollowed ? "secondary" : "default"}
                      className="gap-1.5 shrink-0"
                      disabled={follow.isPending}
                      onClick={() => follow.mutate(s.id)}
                    >
                      {isFollowed ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                      {isFollowed ? t("community.following", "Following") : t("community.follow", "Follow")}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
