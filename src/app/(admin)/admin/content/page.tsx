"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MessageSquare, Trash2 } from "lucide-react";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 10;
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Post {
  id: string;
  content: string;
  post_type: string | null;
  likes_count: number | null;
  created_at: string;
  profiles?: { full_name: string | null } | null;
}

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
  const { data: posts, isLoading: loadingPosts } = useQuery<Post[]>({
    queryKey: ["admin-posts"],
    queryFn: () => apiFetch<Post[]>("/api/posts?limit=50"),
  });

  const deletePost = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/posts/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      toast.success(t("admin.postDeleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle>{t("admin.manageContent")}</CardTitle>
        <CardDescription>{t("admin.manageContentDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        {loadingPosts ? (
          <Spinner />
        ) : posts?.length === 0 ? (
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
                  <TableHead>{t("admin.likes")}</TableHead>
                  <TableHead>{t("admin.date")}</TableHead>
                  <TableHead>{t("admin.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((post) => (
                  <TableRow key={post.id}>
                    <TableCell>
                      <span className="font-medium">
                        {post.profiles?.full_name ?? "Unknown"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <p className="line-clamp-2 max-w-[300px]">{post.content}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{post.post_type ?? "post"}</Badge>
                    </TableCell>
                    <TableCell>{post.likes_count ?? 0}</TableCell>
                    <TableCell>
                      {new Date(post.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deletePost.mutate(post.id)}
                        disabled={deletePost.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              total={posts?.length ?? 0}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
