"use client";

import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Shield,
  Users,
  Trophy,
  Dumbbell,
  MessageSquare,
  Activity,
} from "lucide-react";

import { AdminGeoOverview } from "@/components/admin/AdminGeoOverview";
import { AIAdminBrain } from "@/components/admin/AIAdminBrain";
import { AiPromptManager } from "@/components/admin/AiPromptManager";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminStats {
  totalUsers: number;
  totalZones: number;
  totalGuilds: number;
  activeChallenges: number;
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

function useAdminStats() {
  return useQuery<AdminStats>({
    queryKey: ["admin-stats"],
    queryFn: () => apiFetch<AdminStats>("/api/admin/stats"),
  });
}

function useGuilds() {
  return useQuery<{ id: string }[]>({
    queryKey: ["admin-guilds"],
    queryFn: () => apiFetch("/api/guilds"),
  });
}

function usePosts() {
  return useQuery<{ id: string }[]>({
    queryKey: ["admin-posts"],
    queryFn: () => apiFetch("/api/posts?limit=50"),
  });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminOverviewPage() {
  const { t } = useTranslation();

  const { data: stats, isLoading: loadingStats } = useAdminStats();
  const { data: guilds, isLoading: loadingGuilds } = useGuilds();
  const { data: posts, isLoading: loadingPosts } = usePosts();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-black uppercase tracking-tighter">Strategic Command</h2>
        <AiPromptManager />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Users className="w-3 h-3" />
              {t("admin.userCount")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">
              {loadingStats ? "…" : stats?.totalUsers}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Dumbbell className="w-3 h-3" />
              {t("admin.totalZones")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">
              {loadingStats ? "…" : stats?.totalZones}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Shield className="w-3 h-3" />
              {t("admin.totalGuilds")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-400">
              {loadingStats ? "…" : stats?.totalGuilds}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border-orange-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Trophy className="w-3 h-3" />
              {t("admin.activeChallenges")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-400">
              {loadingStats ? "…" : stats?.activeChallenges}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-pink-500/10 to-pink-600/5 border-pink-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              {t("admin.posts")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pink-400">
              {loadingPosts ? "…" : posts?.length ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-cyan-500/10 to-cyan-600/5 border-cyan-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Activity className="w-3 h-3" />
              {t("admin.guildsActive")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-cyan-400">
              {loadingGuilds ? "…" : guilds?.length ?? 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <AIAdminBrain platformStats={stats || {}} />

      {/* Geographic Analytics */}
      <div className="pt-4 pb-10">
        <AdminGeoOverview />
      </div>
    </div>
  );
}
