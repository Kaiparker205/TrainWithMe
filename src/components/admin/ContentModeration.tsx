"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ShieldCheck, Trash2, Ban, CheckCircle, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { format } from "date-fns";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 20;

// ─── Types ────────────────────────────────────────────────────────────────────

interface ModeratedPost {
  id: string;
  content: string;
  moderation_status: string;
  created_at: string;
  likes_count: number;
  comments_count: number;
  profiles: { full_name: string | null; avatar_url: string | null } | null;
}

type StatusFilter = "ALL" | "approved" | "flagged" | "rejected";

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
  return res.json() as Promise<T>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

const useModeratedPosts = () =>
  useQuery<ModeratedPost[]>({
    queryKey: ["admin-moderated-posts"],
    queryFn: () => apiFetch<ModeratedPost[]>("/api/admin/moderation/posts"),
  });

// ─── Styling maps ─────────────────────────────────────────────────────────────

const statusColors: Record<string, string> = {
  approved: "bg-green-500/20 text-green-400 border-green-500/50",
  flagged:  "bg-yellow-500/20 text-yellow-400 border-yellow-500/50",
  rejected: "bg-red-500/20 text-red-400 border-red-500/50",
};

const statusIcons: Record<string, React.ReactNode> = {
  approved: <CheckCircle className="w-3 h-3" />,
  flagged:  <AlertTriangle className="w-3 h-3" />,
  rejected: <Ban className="w-3 h-3" />,
};

// ─── Component ────────────────────────────────────────────────────────────────

export const ContentModeration = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: posts, isLoading } = useModeratedPosts();
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const [page, setPage] = useState(1);

  const filteredPosts = (posts ?? []).filter(
    (p) => statusFilter === "ALL" || p.moderation_status === statusFilter
  );
  const pagedPosts = filteredPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const updateStatus = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: string }) =>
      apiFetch("/api/posts/moderate", {
        method: "POST",
        body: JSON.stringify({ ids, status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-moderated-posts"] });
      setSelectedPosts(new Set());
      toast.success(t("admin.mod.updateSuccess", "Posts updated successfully"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deletePosts = useMutation({
    mutationFn: (ids: string[]) =>
      apiFetch("/api/posts/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ ids }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-moderated-posts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      setSelectedPosts(new Set());
      setDeleteIds(null);
      toast.success(t("admin.mod.deleteSuccess", "Posts deleted successfully"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleSelect = (id: string) => {
    const next = new Set(selectedPosts);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedPosts(next);
  };

  const toggleAll = () => {
    const pageIds = pagedPosts.map((p) => p.id);
    const allPageSelected = pageIds.every((id) => selectedPosts.has(id));
    const next = new Set(selectedPosts);
    if (allPageSelected) {
      pageIds.forEach((id) => next.delete(id));
    } else {
      pageIds.forEach((id) => next.add(id));
    }
    setSelectedPosts(next);
  };

  const selectedIds = Array.from(selectedPosts);

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              {t("admin.mod.title", "Content Moderation")}
            </CardTitle>
            <CardDescription>{t("admin.mod.desc", "Review, flag, approve, or reject community posts")}</CardDescription>
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) => { setStatusFilter(v as StatusFilter); setPage(1); }}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("admin.mod.allStatuses", "All Statuses")}</SelectItem>
              <SelectItem value="approved">{t("admin.mod.approved", "Approved")}</SelectItem>
              <SelectItem value="flagged">{t("admin.mod.flagged", "Flagged")}</SelectItem>
              <SelectItem value="rejected">{t("admin.mod.rejected", "Rejected")}</SelectItem>
            </SelectContent>
          </Select>

          {selectedPosts.size > 0 && (
            <div className="flex gap-2 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                className="text-green-400 border-green-500/50"
                onClick={() => updateStatus.mutate({ ids: selectedIds, status: "approved" })}
                disabled={updateStatus.isPending}
              >
                <CheckCircle className="w-4 h-4 mr-1" /> {t("admin.mod.approve", "Approve")} ({selectedPosts.size})
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-yellow-400 border-yellow-500/50"
                onClick={() => updateStatus.mutate({ ids: selectedIds, status: "flagged" })}
                disabled={updateStatus.isPending}
              >
                <AlertTriangle className="w-4 h-4 mr-1" /> {t("admin.mod.flag", "Flag")} ({selectedPosts.size})
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-red-400 border-red-500/50"
                onClick={() => updateStatus.mutate({ ids: selectedIds, status: "rejected" })}
                disabled={updateStatus.isPending}
              >
                <Ban className="w-4 h-4 mr-1" /> {t("admin.mod.reject", "Reject")} ({selectedPosts.size})
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setDeleteIds(selectedIds)}
                disabled={deletePosts.isPending}
              >
                <Trash2 className="w-4 h-4 mr-1" /> {t("admin.mod.delete", "Delete")} ({selectedPosts.size})
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={
                        pagedPosts.length > 0 &&
                        pagedPosts.every((p) => selectedPosts.has(p.id))
                      }
                      onCheckedChange={toggleAll}
                    />
                  </TableHead>
                  <TableHead>{t("admin.mod.author", "Author")}</TableHead>
                  <TableHead>{t("admin.mod.content", "Content")}</TableHead>
                  <TableHead>{t("admin.mod.status", "Status")}</TableHead>
                  <TableHead>{t("admin.mod.date", "Date")}</TableHead>
                  <TableHead>{t("admin.mod.actions", "Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedPosts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedPosts.has(post.id)}
                        onCheckedChange={() => toggleSelect(post.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          <AvatarImage src={post.profiles?.avatar_url ?? ""} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {post.profiles?.full_name?.charAt(0) ?? "U"}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{post.profiles?.full_name ?? "Unknown"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[250px] truncate text-sm">
                      {post.content}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={statusColors[post.moderation_status ?? "approved"]}
                      >
                        <span className="flex items-center gap-1">
                          {statusIcons[post.moderation_status ?? "approved"]}
                          {t(`admin.mod.${post.moderation_status ?? "approved"}`, post.moderation_status ?? "approved")}
                        </span>
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {format(new Date(post.created_at), "MMM dd, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-400"
                        onClick={() => setDeleteIds([post.id])}
                        disabled={deletePosts.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              total={filteredPosts.length}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </CardContent>

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteIds}
        onOpenChange={(open) => {
          if (!open) setDeleteIds(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("admin.mod.deleteTitle", "Delete Posts")}
              {deleteIds && deleteIds.length > 1 ? ` (${deleteIds.length})` : ""}
            </DialogTitle>
            <DialogDescription>
              {t(
                "admin.mod.deleteConfirmDesc",
                "This permanently removes the selected posts with their likes and comments. This cannot be undone."
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" onClick={() => setDeleteIds(null)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={deletePosts.isPending}
              onClick={() => deleteIds && deletePosts.mutate(deleteIds)}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              {deletePosts.isPending
                ? t("admin.deleting", "Deleting...")
                : t("admin.confirmDelete", "Delete")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};