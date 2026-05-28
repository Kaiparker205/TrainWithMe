"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Trophy, Flame, Users, Star, Crown,
  GraduationCap, Calendar, Zap, Medal,
} from "lucide-react";
import { AICompetitionInsight } from "@/components/leaderboards/AICompetitionInsight";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Athlete {
  rank: number; userId: string; name: string; avatar: string | null;
  rankTitle: string; level: number; xp: number;
}
interface Coach {
  rank: number; userId: string; name: string; avatar: string | null;
  rating: number; reviews: number; clients: number;
}
interface Guild {
  rank: number; id: string; name: string; icon: string | null;
  members: number; xp: number; leader: string;
}
interface Streaker {
  rank: number; userId: string; name: string; avatar: string | null;
  currentStreak: number; longestStreak: number; multiplier: number; rankTitle: string;
}
interface EventEntry {
  rank: number; id: string; title: string; guildName: string;
  guildIcon: string | null; participants: number; startDate: string; xpReward: number;
}

// ─── API ──────────────────────────────────────────────────────────────────────

const fetch20 = (url: string) =>
  fetch(`${url}?limit=20`).then((r) => r.json());

// ─── Helpers ──────────────────────────────────────────────────────────────────

const medalColor = (rank: number) => {
  if (rank === 1) return "text-yellow-400";
  if (rank === 2) return "text-slate-400";
  if (rank === 3) return "text-amber-600";
  return "text-muted-foreground";
};

const medalIcon = (rank: number) => {
  if (rank <= 3) return <Medal className={`w-5 h-5 ${medalColor(rank)}`} />;
  return <span className={`text-sm font-bold w-5 text-center ${medalColor(rank)}`}>{rank}</span>;
};

function RowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-4 py-3">
      <Skeleton className="w-5 h-5 rounded" />
      <Skeleton className="w-9 h-9 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-5 w-16" />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LeaderboardsPage() {
  const { t } = useTranslation();

  const { data: athletes, isLoading: loadA } = useQuery<Athlete[]>({
    queryKey: ["lb-athletes"],
    queryFn: () => fetch20("/api/leaderboard/athletes"),
  });
  const { data: coaches, isLoading: loadC } = useQuery<Coach[]>({
    queryKey: ["lb-coaches"],
    queryFn: () => fetch20("/api/leaderboard/coaches"),
  });
  const { data: guilds, isLoading: loadG } = useQuery<Guild[]>({
    queryKey: ["lb-guilds"],
    queryFn: () => fetch20("/api/leaderboard/guilds"),
  });
  const { data: streakers, isLoading: loadS } = useQuery<Streaker[]>({
    queryKey: ["lb-streakers"],
    queryFn: () => fetch20("/api/leaderboard/streakers"),
  });
  const { data: events, isLoading: loadE } = useQuery<EventEntry[]>({
    queryKey: ["lb-events"],
    queryFn: () => fetch20("/api/leaderboard/events"),
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-lg">
          <Trophy className="w-7 h-7 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-heading font-bold">{t("leaderboards.title", "Leaderboards")}</h1>
          <p className="text-muted-foreground mt-0.5">{t("leaderboards.subtitle", "See where you stand in the TrainWithMe community")}</p>
        </div>
      </div>

      <AICompetitionInsight boardData={athletes || []} currentUser={null} />

      <Tabs defaultValue="athletes">
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-5 bg-secondary">
          <TabsTrigger value="athletes" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Zap className="w-4 h-4 mr-1.5" /><span className="hidden sm:inline">{t("leaderboards.athletes", "Athletes")}</span>
          </TabsTrigger>
          <TabsTrigger value="coaches" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <GraduationCap className="w-4 h-4 mr-1.5" /><span className="hidden sm:inline">{t("leaderboards.coaches", "Coaches")}</span>
          </TabsTrigger>
          <TabsTrigger value="guilds" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Crown className="w-4 h-4 mr-1.5" /><span className="hidden sm:inline">{t("leaderboards.guilds", "Guilds")}</span>
          </TabsTrigger>
          <TabsTrigger value="streaks" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Flame className="w-4 h-4 mr-1.5" /><span className="hidden sm:inline">{t("leaderboards.streaks", "Streaks")}</span>
          </TabsTrigger>
          <TabsTrigger value="events" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Calendar className="w-4 h-4 mr-1.5" /><span className="hidden sm:inline">{t("leaderboards.events", "Events")}</span>
          </TabsTrigger>
        </TabsList>

        {/* ── Athletes ── */}
        <TabsContent value="athletes" className="mt-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading flex items-center gap-2 text-lg">
                <Zap className="w-5 h-5 text-primary" />
                {t("leaderboards.topAthletes", "Top Athletes by XP")}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-4">
              {loadA ? (
                Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
              ) : !athletes?.length ? (
                <p className="text-center text-muted-foreground py-10">{t("leaderboards.noData", "No data yet.")}</p>
              ) : athletes.map((a) => (
                <div
                  key={a.userId}
                  className={`flex items-center gap-4 px-4 py-3 transition-colors hover:bg-secondary/40 ${a.rank <= 3 ? "bg-amber-500/5" : ""}`}
                >
                  <div className="w-6 flex justify-center shrink-0">{medalIcon(a.rank)}</div>
                  <Avatar className="w-9 h-9 shrink-0">
                    <AvatarImage src={a.avatar ?? ""} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">{a.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{a.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="outline" className="text-xs py-0">{t("leaderboards.lvl", "Lvl")} {a.level}</Badge>
                      <span className="text-xs text-muted-foreground">{a.rankTitle}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-primary">{a.xp.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">XP</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Coaches ── */}
        <TabsContent value="coaches" className="mt-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading flex items-center gap-2 text-lg">
                <GraduationCap className="w-5 h-5 text-primary" />
                {t("leaderboards.topCoaches", "Top Coaches by Rating")}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-4">
              {loadC ? (
                Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
              ) : !coaches?.length ? (
                <p className="text-center text-muted-foreground py-10">{t("leaderboards.noData", "No data yet.")}</p>
              ) : coaches.map((c) => (
                <div
                  key={c.userId}
                  className={`flex items-center gap-4 px-4 py-3 transition-colors hover:bg-secondary/40 ${c.rank <= 3 ? "bg-amber-500/5" : ""}`}
                >
                  <div className="w-6 flex justify-center shrink-0">{medalIcon(c.rank)}</div>
                  <Avatar className="w-9 h-9 shrink-0">
                    <AvatarImage src={c.avatar ?? ""} />
                    <AvatarFallback className="bg-purple-500/10 text-purple-500 text-xs">{c.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.clients} {t("leaderboards.clients", "clients")} · {c.reviews} {t("leaderboards.reviews", "reviews")}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1 justify-end">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span className="font-bold">{c.rating.toFixed(1)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{t("leaderboards.rating", "rating")}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Guilds ── */}
        <TabsContent value="guilds" className="mt-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading flex items-center gap-2 text-lg">
                <Crown className="w-5 h-5 text-primary" />
                {t("leaderboards.topGuilds", "Top Guilds by XP")}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-4">
              {loadG ? (
                Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
              ) : !guilds?.length ? (
                <p className="text-center text-muted-foreground py-10">{t("leaderboards.noData", "No data yet.")}</p>
              ) : guilds.map((g) => (
                <div
                  key={g.id}
                  className={`flex items-center gap-4 px-4 py-3 transition-colors hover:bg-secondary/40 ${g.rank <= 3 ? "bg-amber-500/5" : ""}`}
                >
                  <div className="w-6 flex justify-center shrink-0">{medalIcon(g.rank)}</div>
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-xl shrink-0">
                    {g.icon ?? <Crown className="w-5 h-5 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{g.name}</p>
                    <p className="text-xs text-muted-foreground">
                      <Users className="w-3 h-3 inline mr-1" />{g.members} · {t("leaderboards.leader", "Leader")}: {g.leader}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-primary">{g.xp.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">XP</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Streaks ── */}
        <TabsContent value="streaks" className="mt-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading flex items-center gap-2 text-lg">
                <Flame className="w-5 h-5 text-orange-500" />
                {t("leaderboards.topStreaks", "Top Workout Streaks")}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-4">
              {loadS ? (
                Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
              ) : !streakers?.length ? (
                <p className="text-center text-muted-foreground py-10">{t("leaderboards.noData", "No data yet.")}</p>
              ) : streakers.map((s) => (
                <div
                  key={s.userId}
                  className={`flex items-center gap-4 px-4 py-3 transition-colors hover:bg-secondary/40 ${s.rank <= 3 ? "bg-amber-500/5" : ""}`}
                >
                  <div className="w-6 flex justify-center shrink-0">{medalIcon(s.rank)}</div>
                  <Avatar className="w-9 h-9 shrink-0">
                    <AvatarImage src={s.avatar ?? ""} />
                    <AvatarFallback className="bg-orange-500/10 text-orange-500 text-xs">{s.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("leaderboards.longest", "Best")}: {s.longestStreak} {t("leaderboards.days", "days")}
                      {s.multiplier > 1 && <span className="ml-2 text-orange-500">×{s.multiplier} {t("leaderboards.multiplier", "multiplier")}</span>}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-orange-500 flex items-center gap-1 justify-end">
                      <Flame className="w-4 h-4" />{s.currentStreak}
                    </p>
                    <p className="text-xs text-muted-foreground">{t("leaderboards.days", "days")}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Events ── */}
        <TabsContent value="events" className="mt-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading flex items-center gap-2 text-lg">
                <Calendar className="w-5 h-5 text-primary" />
                {t("leaderboards.upcomingEvents", "Upcoming Events")}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-4">
              {loadE ? (
                Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
              ) : !events?.length ? (
                <p className="text-center text-muted-foreground py-10">{t("leaderboards.noEvents", "No upcoming events.")}</p>
              ) : events.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-secondary/40"
                >
                  <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{e.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {e.guildName} · {new Date(e.startDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="text-xs font-medium flex items-center gap-1 justify-end text-green-500">
                      <Zap className="w-3 h-3" />+{e.xpReward} XP
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <Users className="w-3 h-3 inline mr-1" />{e.participants}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
