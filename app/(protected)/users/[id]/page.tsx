"use client";

import { use } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PostCard } from "@/components/posts/PostCard";
import { RankBadge } from "@/components/gamification/RankBadge";
import { Post } from "@/hooks/usePosts";
import { UserPlus, UserCheck, Users, FileText, Loader2, Dumbbell, Handshake, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserProfile {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  bio: string | null;
  level: number;
  rank: string | null;
  fitnessLevel: string | null;
  isCoach: boolean;
  isVip: boolean;
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
}

interface FollowStatus {
  isFollowing: boolean;
  followersCount: number;
  followingCount: number;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useUserProfile(id: string) {
  return useQuery<UserProfile>({
    queryKey: ["user-profile", id],
    queryFn: async () => {
      const res = await fetch(`/api/users/${id}`);
      if (!res.ok) throw new Error("User not found");
      return res.json();
    },
  });
}

function useUserPosts(id: string) {
  return useQuery<Post[]>({
    queryKey: ["user-posts", id],
    queryFn: async () => {
      const res = await fetch(`/api/users/${id}/posts`);
      if (!res.ok) return [];
      return res.json();
    },
  });
}

function useFollowStatus(id: string, enabled: boolean) {
  return useQuery<FollowStatus>({
    queryKey: ["follow-status", id],
    queryFn: async () => {
      const res = await fetch(`/api/users/${id}/follow`);
      return res.json();
    },
    enabled,
  });
}

interface PartnerStatus {
  id: string | null;
  status: string | null; // PENDING | ACCEPTED | BLOCKED | null
  isInitiator: boolean;
}

function usePartnerStatus(userId: string, enabled: boolean) {
  return useQuery<PartnerStatus>({
    queryKey: ["partner-status", userId],
    queryFn: async () => {
      const res = await fetch("/api/partners");
      if (!res.ok) return { id: null, status: null, isInitiator: false };
      const partners: { id: string; status: string; isInitiator: boolean; partner: { id: string } }[] = await res.json();
      const found = partners.find((p) => p.partner.id === userId);
      return found
        ? { id: found.id, status: found.status, isInitiator: found.isInitiator }
        : { id: null, status: null, isInitiator: false };
    },
    enabled,
  });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const qc = useQueryClient();
  const isMe = session?.user?.id === id;

  const { t } = useTranslation();
  const { data: profile, isLoading } = useUserProfile(id);
  const { data: posts, isLoading: postsLoading } = useUserPosts(id);
  const { data: followStatus } = useFollowStatus(id, !isMe && !!session?.user?.id);
  const { data: partnerStatus } = usePartnerStatus(id, !isMe && !!session?.user?.id);

  const toggleFollow = useMutation({
    mutationFn: () => fetch(`/api/users/${id}/follow`, { method: "POST" }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["follow-status", id] });
      qc.invalidateQueries({ queryKey: ["user-profile", id] });
      qc.invalidateQueries({ queryKey: ["posts", "following"] });
    },
  });

  const sendPartnerRequest = useMutation({
    mutationFn: () =>
      fetch("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id }),
      }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["partner-status", id] });
      toast.success(t("profile.partnerRequestSent"));
    },
    onError: () => toast.error(t("profile.partnerRequestFailed")),
  });

  const acceptPartnerRequest = useMutation({
    mutationFn: () =>
      fetch(`/api/partners/${partnerStatus?.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACCEPTED" }),
      }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["partner-status", id] });
      toast.success(t("profile.partnerRequestAccepted"));
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-20 text-muted-foreground">{t("profile.notFound")}</div>
    );
  }

  const followers = followStatus?.followersCount ?? profile.followersCount;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Profile header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <Avatar className="w-20 h-20 shrink-0">
              <AvatarImage src={profile.avatarUrl ?? undefined} />
              <AvatarFallback className="text-2xl">{profile.name?.charAt(0) ?? "?"}</AvatarFallback>
            </Avatar>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-wrap justify-center sm:justify-start">
                <h1 className="text-2xl font-bold font-heading">{profile.name ?? t("profile.unknown")}</h1>
                {profile.isVerified && <Badge variant="outline" className="text-blue-500 border-blue-500/30">✓ Verified</Badge>}
                {profile.isVip && <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/30">VIP</Badge>}
                {profile.isCoach && (
                  <Badge variant="outline" className="text-violet-500 border-violet-500/30">
                    <Dumbbell className="w-3 h-3 mr-1" />{t("profile.coach")}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                {profile.rank && <RankBadge rank={profile.rank} level={profile.level} size="sm" showLevel />}
                {profile.fitnessLevel && (
                  <span className="text-xs text-muted-foreground capitalize">{profile.fitnessLevel}</span>
                )}
              </div>

              {profile.bio && (
                <p className="text-sm text-muted-foreground">{profile.bio}</p>
              )}

              {/* Stats row */}
              <div className="flex justify-center sm:justify-start gap-6 pt-1 text-sm">
                <div className="text-center">
                  <p className="font-bold text-lg leading-none">{profile.postsCount}</p>
                  <p className="text-muted-foreground text-xs">{t("profile.posts")}</p>
                </div>
                <div className="text-center">
                  <p className="font-bold text-lg leading-none">{followers}</p>
                  <p className="text-muted-foreground text-xs">{t("profile.followers")}</p>
                </div>
                <div className="text-center">
                  <p className="font-bold text-lg leading-none">{followStatus?.followingCount ?? profile.followingCount}</p>
                  <p className="text-muted-foreground text-xs">{t("profile.followingCount")}</p>
                </div>
              </div>
            </div>

            {!isMe && session?.user?.id && (
              <div className="flex flex-col gap-2 shrink-0">
                <Button
                  variant={followStatus?.isFollowing ? "outline" : "default"}
                  onClick={() => toggleFollow.mutate()}
                  disabled={toggleFollow.isPending}
                >
                  {toggleFollow.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : followStatus?.isFollowing ? (
                    <><UserCheck className="w-4 h-4 mr-2" />{t("profile.followingBtn")}</>
                  ) : (
                    <><UserPlus className="w-4 h-4 mr-2" />{t("profile.followBtn")}</>
                  )}
                </Button>

                {/* Training Partner button */}
                {partnerStatus?.status === "ACCEPTED" ? (
                  <Button variant="secondary" asChild>
                    <a href={`/community?chat=${partnerStatus.id}`}>
                      <MessageCircle className="w-4 h-4 mr-2" />{t("profile.chatBtn")}
                    </a>
                  </Button>
                ) : partnerStatus?.status === "PENDING" && !partnerStatus.isInitiator ? (
                  <Button
                    variant="outline"
                    onClick={() => acceptPartnerRequest.mutate()}
                    disabled={acceptPartnerRequest.isPending}
                  >
                    {acceptPartnerRequest.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Handshake className="w-4 h-4 mr-2" />{t("profile.acceptPartnerBtn")}</>}
                  </Button>
                ) : partnerStatus?.status === "PENDING" ? (
                  <Button variant="outline" disabled>
                    <Loader2 className="w-4 h-4 mr-2" />{t("profile.pendingBtn")}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => sendPartnerRequest.mutate()}
                    disabled={sendPartnerRequest.isPending}
                  >
                    {sendPartnerRequest.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Handshake className="w-4 h-4 mr-2" />{t("profile.addPartnerBtn")}</>}
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Posts */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground px-1">
          <FileText className="w-4 h-4" />
          {t("profile.postsHeader", { count: profile.postsCount })}
        </div>

        {postsLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : !posts || posts.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>{t("profile.noPostsYet")}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => <PostCard key={post.id} post={post} />)}
          </div>
        )}
      </div>
    </div>
  );
}
