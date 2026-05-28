"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Heart, MessageCircle, Send, UserPlus, UserCheck, Loader2 } from "lucide-react";
import { Post, useLikePost, useAddComment, usePostComments } from "@/hooks/usePosts";
import { RankBadge } from "@/components/gamification/RankBadge";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";

interface PostCardProps {
  post: Post;
}

// ── Follow button ─────────────────────────────────────────────────────────────

function FollowButton({ userId }: { userId: string }) {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const { t } = useTranslation();
  const me = session?.user?.id;

  const { data } = useQuery({
    queryKey: ["follow-status", userId],
    queryFn: async () => {
      const res = await fetch(`/api/users/${userId}/follow`);
      return res.json() as Promise<{ isFollowing: boolean; followersCount: number }>;
    },
    enabled: !!me && me !== userId,
  });

  const toggle = useMutation({
    mutationFn: () => fetch(`/api/users/${userId}/follow`, { method: "POST" }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["follow-status", userId] });
      qc.invalidateQueries({ queryKey: ["posts", "following"] });
    },
  });

  if (!me || me === userId) return null;

  return (
    <Button
      size="sm"
      variant={data?.isFollowing ? "outline" : "default"}
      className="h-7 px-2 text-xs"
      onClick={() => toggle.mutate()}
      disabled={toggle.isPending}
    >
      {toggle.isPending ? (
        <Loader2 className="w-3 h-3 animate-spin" />
      ) : data?.isFollowing ? (
        <><UserCheck className="w-3 h-3 mr-1" />{t("post.following")}</>
      ) : (
        <><UserPlus className="w-3 h-3 mr-1" />{t("post.follow")}</>
      )}
    </Button>
  );
}

// ── ImageGallery ──────────────────────────────────────────────────────────────

function ImageGallery({ urls }: { urls: string[] }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const count = urls.length;
  const shown = Math.min(count, 4);
  const extra = count - 4;

  const gridClass =
    count === 1 ? "grid-cols-1" :
    count === 2 ? "grid-cols-2" :
    "grid-cols-2";

  return (
    <>
      <div className={`grid gap-1 rounded-lg overflow-hidden ${gridClass}`}>
        {urls.slice(0, shown).map((url, i) => {
          const isLastVisible = i === shown - 1 && extra > 0;
          const spanClass = count === 3 && i === 0 ? "row-span-2" : "";
          return (
            <div
              key={url}
              className={`relative cursor-pointer overflow-hidden bg-muted ${spanClass} ${count === 1 ? "aspect-video" : "aspect-square"}`}
              onClick={() => setLightbox(i)}
            >
              <img
                src={url}
                alt={`Image ${i + 1}`}
                className="w-full h-full object-cover transition-transform hover:scale-105"
              />
              {isLastVisible && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">+{extra + 1}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {lightbox !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-4 right-4 text-white text-3xl leading-none"
            onClick={() => setLightbox(null)}
          >
            ×
          </button>
          <button
            className="absolute left-4 text-white text-4xl leading-none disabled:opacity-30"
            disabled={lightbox === 0}
            onClick={(e) => { e.stopPropagation(); setLightbox((p) => Math.max(0, (p ?? 0) - 1)); }}
          >
            ‹
          </button>
          <img
            src={urls[lightbox]}
            alt={`Image ${lightbox + 1}`}
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="absolute right-4 text-white text-4xl leading-none disabled:opacity-30"
            disabled={lightbox === urls.length - 1}
            onClick={(e) => { e.stopPropagation(); setLightbox((p) => Math.min(urls.length - 1, (p ?? 0) + 1)); }}
          >
            ›
          </button>
          <span className="absolute bottom-4 text-white text-sm">{lightbox + 1} / {urls.length}</span>
        </div>
      )}
    </>
  );
}

// ── PostCard ──────────────────────────────────────────────────────────────────

export const PostCard = ({ post }: PostCardProps) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText]   = useState("");
  const likePost    = useLikePost();
  const addComment  = useAddComment();
  const { t }       = useTranslation();
  const { data: comments } = usePostComments(showComments ? post.id : "");

  const handleLike = () => likePost.mutate({ postId: post.id });

  const handleComment = () => {
    if (!commentText.trim()) return;
    addComment.mutate(
      { postId: post.id, content: commentText },
      { onSuccess: () => setCommentText("") }
    );
  };

  const authorHref = post.author_id ? `/users/${post.author_id}` : undefined;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-start gap-4 pb-2">
        {authorHref ? (
          <Link href={authorHref}>
            <Avatar className="w-10 h-10 hover:ring-2 hover:ring-primary transition-all">
              <AvatarImage src={post.profiles?.avatar_url || undefined} />
              <AvatarFallback>{post.profiles?.full_name?.charAt(0) || "U"}</AvatarFallback>
            </Avatar>
          </Link>
        ) : (
          <Avatar className="w-10 h-10">
            <AvatarImage src={post.profiles?.avatar_url || undefined} />
            <AvatarFallback>{post.profiles?.full_name?.charAt(0) || "U"}</AvatarFallback>
          </Avatar>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {authorHref ? (
              <Link href={authorHref} className="font-medium hover:underline truncate">
                {post.profiles?.full_name || t("post.anonymous")}
              </Link>
            ) : (
              <span className="font-medium">{post.profiles?.full_name || t("post.anonymous")}</span>
            )}
            {post.profiles?.rank && (
              <RankBadge rank={post.profiles.rank} level={post.profiles.level} size="sm" showLevel={false} />
            )}
            {post.author_id && <FollowButton userId={post.author_id} />}
          </div>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="whitespace-pre-wrap">{post.content}</p>

        {post.image_urls && post.image_urls.length > 0 && (
          <ImageGallery urls={post.image_urls} />
        )}

        {post.video_url && (
          <video src={post.video_url} controls className="rounded-lg w-full max-h-96" />
        )}

        <div className="flex items-center gap-4 pt-2 border-t border-border">
          <Button
            variant="ghost" size="sm"
            onClick={handleLike}
            className={cn(post.user_has_liked && "text-red-500")}
          >
            <Heart className={cn("w-4 h-4 mr-1", post.user_has_liked && "fill-current")} />
            {post.likes_count || 0}
          </Button>

          <Button variant="ghost" size="sm" onClick={() => setShowComments(!showComments)}>
            <MessageCircle className="w-4 h-4 mr-1" />
            {post.comments_count || 0}
          </Button>
        </div>

        {showComments && (
          <div className="space-y-3 pt-2">
            {comments?.map((comment: { id: string; content: string; profiles?: { full_name?: string | null; avatar_url?: string | null } | null }) => (
              <div key={comment.id} className="flex gap-2">
                <Avatar className="w-6 h-6">
                  <AvatarImage src={comment.profiles?.avatar_url || undefined} />
                  <AvatarFallback className="text-xs">
                    {comment.profiles?.full_name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 bg-muted rounded-lg p-2">
                  <span className="text-sm font-medium">{comment.profiles?.full_name || "Anonymous"}</span>
                  <p className="text-sm">{comment.content}</p>
                </div>
              </div>
            ))}

            <div className="flex gap-2">
              <Input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={t("post.commentPlaceholder")}
                onKeyDown={(e) => e.key === "Enter" && handleComment()}
              />
              <Button size="icon" onClick={handleComment} disabled={!commentText.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
