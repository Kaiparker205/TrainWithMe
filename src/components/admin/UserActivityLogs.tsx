"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Activity, Dumbbell, MessageSquare, Trophy, Users, RefreshCw } from "lucide-react";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 20;
import { format, formatDistanceToNow } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ActivityLog {
  type: string;
  user_name: string;
  avatar_url: string | null;
  description: string;
  timestamp: string;
}

type FilterType = "all" | "workout" | "post" | "guild_join" | "achievement";

// ─── Config ───────────────────────────────────────────────────────────────────

const FILTERS: { key: FilterType; label: string; icon: React.ReactNode }[] = [
  { key: "all",         label: "All",          icon: <Activity      className="w-3.5 h-3.5" /> },
  { key: "workout",     label: "Workouts",     icon: <Dumbbell      className="w-3.5 h-3.5" /> },
  { key: "post",        label: "Posts",        icon: <MessageSquare className="w-3.5 h-3.5" /> },
  { key: "guild_join",  label: "Guild Joins",  icon: <Users         className="w-3.5 h-3.5" /> },
  { key: "achievement", label: "Achievements", icon: <Trophy        className="w-3.5 h-3.5" /> },
];

const activityIcons: Record<string, React.ReactNode> = {
  workout:     <Dumbbell      className="w-3.5 h-3.5" />,
  post:        <MessageSquare className="w-3.5 h-3.5" />,
  guild_join:  <Users         className="w-3.5 h-3.5" />,
  achievement: <Trophy        className="w-3.5 h-3.5" />,
};

const activityColors: Record<string, string> = {
  workout:     "bg-green-500/20 text-green-400 border-green-500/30",
  post:        "bg-blue-500/20 text-blue-400 border-blue-500/30",
  guild_join:  "bg-purple-500/20 text-purple-400 border-purple-500/30",
  achievement: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
};

// ─── Component ────────────────────────────────────────────────────────────────

export const UserActivityLogs = () => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<FilterType>("all");
  const [page, setPage] = useState(1);

  const {
    data: activities,
    isLoading,
    isFetching,
    dataUpdatedAt,
    refetch,
  } = useQuery<ActivityLog[]>({
    queryKey: ["admin-user-activity"],
    queryFn: async () => {
      const res = await fetch("/api/admin/activity", {
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? res.statusText);
      }
      return res.json() as Promise<ActivityLog[]>;
    },
    refetchInterval: 30_000,
  });

  const filtered =
    filter === "all"
      ? (activities ?? [])
      : (activities ?? []).filter((a) => a.type === filter);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const lastUpdated = dataUpdatedAt
    ? formatDistanceToNow(new Date(dataUpdatedAt), { addSuffix: true })
    : null;

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="flex items-center gap-2">
              {/* Live pulse dot */}
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
              </span>
              {t("admin.logs.title", "User Activity Logs")}
            </CardTitle>
            <CardDescription className="mt-1">
              {t("admin.logs.desc", "Real-time feed of user actions across the platform")}
              {lastUpdated && (
                <span className="ml-2 text-xs text-muted-foreground/60">
                  · {t("admin.logs.updated", "Updated")} {lastUpdated}
                </span>
              )}
            </CardDescription>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {t("admin.logs.refresh", "Refresh")}
          </Button>
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {FILTERS.map((f) => {
            const count =
              f.key === "all"
                ? activities?.length ?? 0
                : activities?.filter((a) => a.type === f.key).length ?? 0;
            return (
              <Button
                key={f.key}
                variant={filter === f.key ? "default" : "outline"}
                size="sm"
                onClick={() => { setFilter(f.key); setPage(1); }}
                className="flex items-center gap-1.5 h-7 text-xs px-2.5"
              >
                {f.icon}
                {f.label}
                {count > 0 && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                      filter === f.key
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
            <Activity className="w-10 h-10 opacity-30" />
            <p className="text-sm">{t("admin.logs.noLogs", "No activity logs found")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.logs.user", "User")}</TableHead>
                  <TableHead>{t("admin.logs.type", "Type")}</TableHead>
                  <TableHead>{t("admin.logs.activity", "Activity")}</TableHead>
                  <TableHead className="whitespace-nowrap">{t("admin.logs.time", "Time")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((activity, idx) => (
                  <TableRow key={idx} className="hover:bg-secondary/40 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={activity.avatar_url ?? ""} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {activity.user_name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium text-sm whitespace-nowrap">
                          {activity.user_name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`flex items-center gap-1 w-fit ${activityColors[activity.type] ?? ""}`}
                      >
                        {activityIcons[activity.type]}
                        <span className="capitalize">{activity.type.replace(/_/g, " ")}</span>
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm max-w-xs truncate text-muted-foreground">
                      {activity.description}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      <span title={format(new Date(activity.timestamp), "PPpp")}>
                        {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              total={filtered.length}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
};
