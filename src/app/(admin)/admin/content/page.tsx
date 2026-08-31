"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MessageSquare,
  Trash2,
  Search,
  Heart,
  MessagesSquare,
  Image as ImageIcon,
  Video,
  Globe,
  Dumbbell,
  Shield,
} from "lucide-react";
import { TablePagination } from "@/components/ui/table-pagination";
import { toast } from "sonner";

const PAGE_SIZE = 10;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Post {
  id: string;
  content: string;
  created_at: string;
  zone_id: string | null;
  guild_id: string | null;
  likes_count: number;
  comments_count: number;
  image_urls: string[];
  video_url: string | null;
  profiles?: { full_name: string | null } | null;
}

type PostType = "global" | "zone" | "guild";
type TypeFilter = "ALL" | PostType;

function postType(post: Post): PostType {
  if (post.guild_id) return "guild";
  if (post.zone_id) return "zone";
  return "global";
}

const typeBadges: Record<PostType, { className: string; icon: React.ReactNode }> = {
  global: {
    className: "bg-blue-500/20 text-blue-400 border-blue-500/50",
    icon: <Globe className="w-3 h-3" />,
  },
  zone: {
    className: "bg-green-500/20 text-green-400 border-green-500/50",
    icon: <Dumbbell className="w-3 h-3" />,
  },
  guild: {
    className: "bg-purple-500/20 text-purple-400 border-purple-500/50",
    icon: <Shield className="w-3 h-3" />,
  },
};

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ContentPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);

  const { data: posts, isLoading: loadingPosts } = useQuery<Post[]>({
    queryKey: ["admin-posts"],
    queryFn: () => apiFetch<Post[]>("/api/posts"),
  });

  const deletePost = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/posts/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      toast.success(t("admin.postDeleted"));
      setDeleteTarget(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filteredPosts = posts?.filter((post) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      post.content.toLowerCase().includes(q) ||
      (post.profiles?.full_name ?? "").toLowerCase().includes(q);
    const matchesType = typeFilter === "ALL" || postType(post) === typeFilter;
    return matchesSearch && matchesType;
  });
  const pagedPosts = filteredPosts?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle>{t("admin.manageContent")}</CardTitle>
            <CardDescription>{t("admin.manageContentDesc")}</CardDescription>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("admin.searchPosts", "Search posts or authors...")}
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                className="pl-9 w-64"
              />
            </div>
            <Select
              value={typeFilter}
              onValueChange={(v) => { setTypeFilter(v as TypeFilter); setPage(1); }}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("admin.allTypes", "All Types")}</SelectItem>
                <SelectItem value="global">{t("admin.typeGlobal", "Global")}</SelectItem>
                <SelectItem value="zone">{t("admin.typeZone", "Zone")}</SelectItem>
                <SelectItem value="guild">{t("admin.typeGuild", "Guild")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loadingPosts ? (
          <Spinner />
        ) : filteredPosts?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>{t("admin.noPosts")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.author")}</TableHead>
                  <TableHead>{t("admin.content")}</TableHead>
                  <TableHead>{t("admin.type")}</TableHead>
                  <TableHead>{t("admin.engagement", "Engagement")}</TableHead>
                  <TableHead>{t("admin.date")}</TableHead>
                  <TableHead>{t("admin.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedPosts?.map((post) => {
                  const type = postType(post);
                  return (
                    <TableRow key={post.id}>
                      <TableCell>
                        <span className="font-medium">
                          {post.profiles?.full_name ?? "Unknown"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 max-w-[300px]">
                          <p className="line-clamp-2 flex-1">
                            {post.content || (
                              <span className="text-muted-foreground italic">
                                {t("admin.mediaOnly", "(media only)")}
                              </span>
                            )}
                          </p>
                          {post.image_urls.length > 0 && (
                            <ImageIcon className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}
                          {post.video_url && (
                            <Video className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`${typeBadges[type].className} flex items-center gap-1 w-fit`}
                        >
                          {typeBadges[type].icon}
                          {type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5" />
                            {post.likes_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessagesSquare className="w-3.5 h-3.5" />
                            {post.comments_count}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(post.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(post)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <TablePagination
              total={filteredPosts?.length ?? 0}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </CardContent>

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.deletePost", "Delete Post")}</DialogTitle>
            <DialogDescription>
              {t(
                "admin.deletePostDesc",
                "This permanently removes the post with its likes and comments. This cannot be undone."
              )}
            </DialogDescription>
          </DialogHeader>
          {deleteTarget && (
            <div className="rounded-lg border border-border bg-secondary/30 p-3 text-sm">
              <p className="font-medium mb-1">
                {deleteTarget.profiles?.full_name ?? "Unknown"}
              </p>
              <p className="line-clamp-3 text-muted-foreground">
                {deleteTarget.content || t("admin.mediaOnly", "(media only)")}
              </p>
            </div>
          )}
          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={deletePost.isPending}
              onClick={() => deleteTarget && deletePost.mutate(deleteTarget.id)}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              {deletePost.isPending
                ? t("admin.deleting", "Deleting...")
                : t("admin.confirmDelete", "Delete")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
