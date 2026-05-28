"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { BookOpen, MessageSquare, Plus, Loader2, ArrowLeft, Send } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { AIGuideSensei } from "@/components/guides/AIGuideSensei";
import { AIGuideCuration } from "@/components/guides/AIGuideCuration";

// ─── Types ────────────────────────────────────────────────────────────────────

interface GuildGuide {
  id: string;
  title: string;
  content: string;
  created_at: string;
  comments_count: number;
  author: { id: string; name: string; avatar_url: string | null };
}

interface GuildGuideComment {
  id: string;
  content: string;
  created_at: string;
  author: { id: string; name: string; avatar_url: string | null };
}

interface UserGuild {
  guild_id: string;
  role: string;
  guilds: { id: string; name: string };
}

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    const e = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(e.error ?? res.statusText);
  }
  return res.json();
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useUserGuild() {
  return useQuery<UserGuild | null>({
    queryKey: ["user-guild"],
    queryFn: () => apiFetch("/api/guilds/user"),
  });
}

function useGuildGuides(guildId: string) {
  return useQuery<GuildGuide[]>({
    queryKey: ["guild-guides", guildId],
    queryFn: () => apiFetch(`/api/guilds/${guildId}/guides`),
    enabled: !!guildId,
  });
}

function useCreateGuide(guildId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { title: string; content: string }) =>
      apiFetch(`/api/guilds/${guildId}/guides`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guild-guides", guildId] }),
  });
}

function useGuideComments(guildId: string, guideId: string) {
  return useQuery<GuildGuideComment[]>({
    queryKey: ["guide-comments", guideId],
    queryFn: () => apiFetch(`/api/guilds/${guildId}/guides/${guideId}/comments`),
    enabled: !!guideId && !!guildId,
  });
}

function useAddComment(guildId: string, guideId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) =>
      apiFetch(`/api/guilds/${guildId}/guides/${guideId}/comments`, {
        method: "POST",
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guide-comments", guideId] });
      qc.invalidateQueries({ queryKey: ["guild-guides", guildId] });
    },
  });
}

// ─── GuideCard ────────────────────────────────────────────────────────────────

function GuideCard({ guide, onClick }: { guide: GuildGuide; onClick: () => void }) {
  return (
    <Card
      className="cursor-pointer hover:border-primary/50 transition-colors"
      onClick={onClick}
    >
      <CardContent className="pt-4 pb-3">
        <h3 className="font-semibold truncate mb-1">{guide.title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-2">{guide.content}</p>
        <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
          <Avatar className="w-5 h-5">
            <AvatarImage src={guide.author.avatar_url ?? undefined} />
            <AvatarFallback className="text-[9px]">{guide.author.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <span>{guide.author.name}</span>
          <span>·</span>
          <span>{formatDistanceToNow(new Date(guide.created_at), { addSuffix: true })}</span>
          <span className="flex items-center gap-1 ml-auto">
            <MessageSquare className="w-3 h-3" />{guide.comments_count}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── GuideDetail ─────────────────────────────────────────────────────────────

function GuideDetail({
  guide,
  guildId,
  onBack,
}: {
  guide: GuildGuide;
  guildId: string;
  onBack: () => void;
}) {
  const { toast } = useToast();
  const [comment, setComment] = useState("");
  const { data: comments = [], isLoading } = useGuideComments(guildId, guide.id);
  const addComment = useAddComment(guildId, guide.id);

  function handleSubmit() {
    if (!comment.trim() || addComment.isPending) return;
    addComment.mutate(comment, {
      onSuccess: () => setComment(""),
      onError: (err: any) => toast({ title: err.message, variant: "destructive" }),
    });
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="w-4 h-4 mr-1" />Back to guides
      </Button>

      <AIGuideSensei guideTitle={guide.title} />

      {/* Guide content */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">{guide.title}</CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Avatar className="w-5 h-5">
              <AvatarImage src={guide.author.avatar_url ?? undefined} />
              <AvatarFallback className="text-xs">{guide.author.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span>{guide.author.name}</span>
            <span>·</span>
            <span>{formatDistanceToNow(new Date(guide.created_at), { addSuffix: true })}</span>
          </div>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{guide.content}</p>
        </CardContent>
      </Card>

      {/* Comments */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            Comments{comments.length > 0 && ` (${comments.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : comments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-2">
              No comments yet. Be the first!
            </p>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar className="w-7 h-7 shrink-0">
                    <AvatarImage src={c.author.avatar_url ?? undefined} />
                    <AvatarFallback className="text-xs">{c.author.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 bg-muted rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-medium">{c.author.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Separator />

          {/* Add comment */}
          <div className="flex gap-2">
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment... (Enter to send)"
              className="min-h-[60px] resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
            <Button
              size="sm"
              className="self-end"
              disabled={!comment.trim() || addComment.isPending}
              onClick={handleSubmit}
            >
              {addComment.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── CreateGuideForm ──────────────────────────────────────────────────────────

function CreateGuideForm({ guildId, onSuccess }: { guildId: string; onSuccess: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", content: "" });
  const createGuide = useCreateGuide(guildId);

  function handleSubmit() {
    if (!form.title.trim() || !form.content.trim()) return;
    createGuide.mutate(form, {
      onSuccess: () => {
        setOpen(false);
        setForm({ title: "", content: "" });
        toast({ title: "Guide published!" });
        onSuccess();
      },
      onError: (err: any) => toast({ title: err.message, variant: "destructive" }),
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="w-4 h-4 mr-2" />New Guide</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a Guide</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Title *</label>
            <Input
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., How to improve your squat form"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Content *</label>
            <Textarea
              value={form.content}
              onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
              placeholder="Share your knowledge with the guild..."
              rows={8}
            />
          </div>
          <Button
            className="w-full"
            disabled={!form.title.trim() || !form.content.trim() || createGuide.isPending}
            onClick={handleSubmit}
          >
            {createGuide.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Publish Guide
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const GuidesPage = () => {
  const [selectedGuide, setSelectedGuide] = useState<GuildGuide | null>(null);
  const { data: userGuild, isLoading: guildLoading } = useUserGuild();
  const guildId = userGuild?.guilds?.id ?? "";
  const { data: guides = [], isLoading: guidesLoading } = useGuildGuides(guildId);

  if (guildLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!userGuild) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
            <BookOpen className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">Guides</h1>
            <p className="text-muted-foreground">Guild knowledge base</p>
          </div>
        </div>
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-40" />
            <p className="font-medium mb-1">You are not in a guild yet</p>
            <p className="text-sm">Join a guild to access and share guides.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
            <BookOpen className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">Guides</h1>
            <p className="text-muted-foreground">{userGuild.guilds.name} · Knowledge base</p>
          </div>
        </div>
        {!selectedGuide && <CreateGuideForm guildId={guildId} onSuccess={() => {}} />}
      </div>

      {!selectedGuide && <AIGuideCuration guidesList={guides.map(g => ({ title: g.title }))} />}

      {selectedGuide ? (
        <GuideDetail
          guide={selectedGuide}
          guildId={guildId}
          onBack={() => setSelectedGuide(null)}
        />
      ) : guidesLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : guides.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-40" />
            <p className="font-medium mb-1">No guides yet</p>
            <p className="text-sm">Be the first to share knowledge with your guild!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {guides.map((guide) => (
            <GuideCard
              key={guide.id}
              guide={guide}
              onClick={() => setSelectedGuide(guide)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default GuidesPage;
