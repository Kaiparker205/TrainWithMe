"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Loader2, MapPin, Plus, Check, Compass } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

interface ZoneCandidate {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  iconUrl: string | null;
  memberCount: number;
  matchesInterest: boolean;
}

interface ZoneSuggestion extends ZoneCandidate {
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

export function AIZoneSuggestions() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<ZoneSuggestion[]>([]);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  const join = useMutation({
    mutationFn: (zoneId: string) => apiFetch<{ id: string }>("/api/zones/join", { method: "POST", body: JSON.stringify({ zoneId }) }),
    onSuccess: (_data, zoneId) => {
      setJoinedIds((prev) => [...prev, zoneId]);
      qc.invalidateQueries({ queryKey: ["my-zones"] });
      toast({ title: t("community.zoneJoined", "Joined the zone!") });
    },
    onError: (e: Error) => toast({ title: t("community.somethingWentWrong", "Something went wrong"), description: e.message, variant: "destructive" }),
  });

  const loadSuggestions = async () => {
    setLoading(true);
    setSuggestions([]);
    try {
      const candidates = await apiFetch<ZoneCandidate[]>("/api/zones/suggestions");
      if (candidates.length === 0) {
        setHasLoaded(true);
        return;
      }

      const res = await fetch("/api/ai/coach/assistant", {
        method: "POST",
        body: JSON.stringify({
          action: "suggest_zones",
          clientData: candidates,
          prompt: `Here is a list of sport zones (communities) I haven't joined yet (as JSON), each with category, description, member count and whether it matches my declared interests: ${JSON.stringify(candidates)}.
Pick the 5 most worth joining for an active fitness app user — favor zones that match my interests, have a healthy member count, or sound fun/useful from their description.
Reply with ONLY a JSON array (no markdown, no extra text) of objects shaped like {"id": "<zone id from the list>", "reason": "<one short, friendly sentence on why to join it>"}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI suggestion failed");

      let picks: { id: string; reason: string }[] = [];
      try {
        const cleaned = String(data.result ?? "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
        picks = JSON.parse(cleaned);
      } catch {
        picks = candidates.slice(0, 5).map((c) => ({
          id: c.id,
          reason: c.matchesInterest
            ? "Matches one of your declared sport interests."
            : `A popular zone with ${c.memberCount} member${c.memberCount === 1 ? "" : "s"}.`,
        }));
      }

      const byId = new Map(candidates.map((c) => [c.id, c]));
      const merged = picks
        .map((p) => {
          const c = byId.get(p.id);
          return c ? { ...c, reason: p.reason } : null;
        })
        .filter((s): s is ZoneSuggestion => !!s);

      setSuggestions(merged.length > 0 ? merged : candidates.slice(0, 5).map((c) => ({ ...c, reason: "An active sport zone you might enjoy." })));
    } catch (e: any) {
      toast({ title: t("community.zoneSuggestionsLoadFailed", "Couldn't load zone suggestions"), description: e.message, variant: "destructive" });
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
        <Compass className="w-4 h-4 text-blue-500" /> {t("community.discoverZones", "Discover Zones")}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-500" /> {t("community.suggestedZones", "Suggested Sport Zones")}
            </DialogTitle>
            <DialogDescription>
              {t("community.suggestedZonesDesc", "AI picks zones to join based on your interests, category and activity.")}
            </DialogDescription>
          </DialogHeader>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              <p className="text-sm">{t("community.findingZones", "Finding zones you might like to join...")}</p>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-muted-foreground">
              <MapPin className="w-10 h-10 opacity-40" />
              <p className="text-sm">{t("community.noZoneSuggestionsYet", "No new zone suggestions right now — you might already be in every active zone.")}</p>
            </div>
          ) : (
            <div className="space-y-3 mt-2">
              {suggestions.map((z) => {
                const isJoined = joinedIds.includes(z.id);
                return (
                  <div key={z.id} className="flex items-start gap-3 p-3 rounded-xl border border-border bg-secondary/20">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0 text-white">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-semibold text-sm truncate">{z.name}</p>
                        {z.category && <Badge variant="outline" className="text-[10px] py-0">{z.category}</Badge>}
                        {z.matchesInterest && <Badge variant="secondary" className="text-[10px] py-0">{t("community.matchesInterest", "Matches your interests")}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{z.reason}</p>
                      <p className="text-[11px] text-muted-foreground mt-1">{t("community.zoneMemberCount", "{{count}} members", { count: z.memberCount })}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={isJoined ? "secondary" : "default"}
                      className="gap-1.5 shrink-0"
                      disabled={join.isPending || isJoined}
                      onClick={() => join.mutate(z.id)}
                    >
                      {isJoined ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {isJoined ? t("community.joined", "Joined") : t("community.join", "Join")}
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
