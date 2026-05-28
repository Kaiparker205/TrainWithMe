"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Shield, Trash2 } from "lucide-react";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 10;
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Guild {
  id: string;
  name: string;
  description: string | null;
  icon_url: string | null;
  member_count: number | null;
  xp_total: number | null;
  sport_zones?: { name: string } | null;
  created_at: string;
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

export default function GuildsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const { data: guilds, isLoading: loadingGuilds } = useQuery<Guild[]>({
    queryKey: ["admin-guilds"],
    queryFn: () => apiFetch<Guild[]>("/api/guilds"),
  });

  const deleteGuild = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/guilds/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-guilds"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      toast.success(t("admin.guildDeleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle>{t("admin.manageGuilds")}</CardTitle>
        <CardDescription>{t("admin.manageGuildsDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        {loadingGuilds ? (
          <Spinner />
        ) : guilds?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>{t("admin.noGuilds")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.guild")}</TableHead>
                  <TableHead>{t("admin.zone")}</TableHead>
                  <TableHead>{t("admin.members")}</TableHead>
                  <TableHead>{t("admin.xp")}</TableHead>
                  <TableHead>{t("admin.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {guilds?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((guild) => (
                  <TableRow key={guild.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={guild.icon_url ?? ""} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {guild.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{guild.name}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {guild.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{guild.sport_zones?.name ?? "N/A"}</TableCell>
                    <TableCell>{guild.member_count ?? 0}</TableCell>
                    <TableCell>
                      <span className="text-primary font-medium">
                        {guild.xp_total ?? 0} XP
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteGuild.mutate(guild.id)}
                        disabled={deleteGuild.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              total={guilds?.length ?? 0}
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
