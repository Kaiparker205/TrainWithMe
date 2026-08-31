"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MessageSquare, Globe, MapPin, Users, UserCheck, Loader2 } from "lucide-react";
import { PostCard } from "@/components/posts/PostCard";
import { CreatePostForm } from "@/components/posts/CreatePostForm";
import { Post } from "@/hooks/usePosts";
import { useTranslation } from "react-i18next";
import { AICommunityDigest } from "@/components/community/AICommunityDigest";
import { AIFollowSuggestions } from "@/components/community/AIFollowSuggestions";
import { AIZoneSuggestions } from "@/components/community/AIZoneSuggestions";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Zone {
  id: string;
  name: string;
  icon?: string | null;
  member_count?: number;
}

interface UserGuild {
  guild_id: string;
  guild?: { name: string } | null;
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useMyZones() {
  return useQuery<Zone[]>({
    queryKey: ["my-zones"],
    queryFn: () => apiFetch<Zone[]>("/api/zones/my"),
  });
}

function usePosts(opts: { zoneId?: string; following?: boolean; global?: boolean } = {}) {
  const params = new URLSearchParams();
  if (opts.zoneId) params.set("zoneId", opts.zoneId);
  if (opts.following) params.set("following", "true");

  return useQuery<Post[]>({
    queryKey: ["posts", opts.zoneId ?? (opts.following ? "following" : "global")],
    queryFn: () => apiFetch<Post[]>(`/api/posts?${params.toString()}`),
  });
}

function useUserGuild() {
  return useQuery<UserGuild | null>({
    queryKey: ["user-guild"],
    queryFn: () => apiFetch<UserGuild | null>("/api/guilds/user"),
  });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const Community = () => {
  const { t } = useTranslation();
  const [selectedZone, setSelectedZone] = useState<string>("");

  const { data: myZones, isLoading: zonesLoading } = useMyZones();

  const activeZone = selectedZone || myZones?.[0]?.id || "";

  const { data: zonePosts,      isLoading: zonePostsLoading }      = usePosts({ zoneId: activeZone });
  const { data: globalPosts,    isLoading: globalPostsLoading }    = usePosts({ global: true });
  const { data: followingPosts, isLoading: followingPostsLoading } = usePosts({ following: true });

  if (zonesLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const noZones = !myZones || myZones.length === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
            <MessageSquare className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("community.title")}</h1>
            <p className="text-muted-foreground">{t("community.subtitle")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <AIZoneSuggestions />
          <AIFollowSuggestions />
        </div>
      </div>

      <Tabs defaultValue="global" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="global">
              <Globe className="w-4 h-4 mr-1.5" />
              {t("community.tabGlobal", "Global")}
            </TabsTrigger>
            <TabsTrigger value="following">
              <UserCheck className="w-4 h-4 mr-1.5" />
              {t("community.tabFollowing", "Following")}
            </TabsTrigger>
            <TabsTrigger value="zone" disabled={noZones}>
              <MapPin className="w-4 h-4 mr-1.5" />
              {t("community.tabMyZone", "My Zone")}
              {myZones && myZones.length > 0 && (
                <span className="ml-1.5 text-xs opacity-70">({myZones.length})</span>
              )}
            </TabsTrigger>
          </TabsList>

          {!noZones && myZones && myZones.length > 1 && (
            <Select value={activeZone} onValueChange={setSelectedZone}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder={t("community.selectZone") as string} />
              </SelectTrigger>
              <SelectContent>
                {myZones.map((zone) => (
                  <SelectItem key={zone.id} value={zone.id}>
                    {zone.name}
                    {zone.member_count != null && (
                      <span className="ml-1.5 text-xs text-muted-foreground"> ({zone.member_count})</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* ── Global tab ── */}
        <TabsContent value="global" className="space-y-4">
          <AICommunityDigest posts={globalPosts || []} />
          <CreatePostForm />
          {globalPostsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : globalPosts?.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="py-8 text-center text-muted-foreground">
                <Globe className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>{t("community.noPostsYet", "No posts yet.")}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {globalPosts?.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          )}
        </TabsContent>

        {/* ── Following tab ── */}
        <TabsContent value="following" className="space-y-4">
          {followingPostsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : followingPosts?.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="py-8 text-center text-muted-foreground space-y-3">
                <UserCheck className="w-12 h-12 mx-auto mb-1 opacity-50" />
                <p>{t("community.notFollowingAnyone", "Follow people to see their posts here.")}</p>
                <div className="flex justify-center"><AIFollowSuggestions /></div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {followingPosts?.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          )}
        </TabsContent>

        {/* ── My Zone tab ── */}
        <TabsContent value="zone" className="space-y-4">
          {noZones ? (
            <Card className="bg-card border-border">
              <CardContent className="py-8 text-center text-muted-foreground space-y-3">
                <MapPin className="w-12 h-12 mx-auto mb-1 opacity-50" />
                <p>{t("community.notInAnyZone", "You have not joined any sport zone yet.")}</p>
                <div className="flex justify-center"><AIZoneSuggestions /></div>
              </CardContent>
            </Card>
          ) : (
            <>
              {myZones && myZones.length === 1 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" /><span>{myZones[0].name}</span>
                </div>
              )}
              {activeZone && <CreatePostForm zoneId={activeZone} />}
              {zonePostsLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : zonePosts?.length === 0 ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-8 text-center text-muted-foreground">
                    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>{t("community.noPostsYet", "No posts yet.")}</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {zonePosts?.map((post) => <PostCard key={post.id} post={post} />)}
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Community;
