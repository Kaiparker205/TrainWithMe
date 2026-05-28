"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Shield, Plus, Users, Trophy, Crown, Loader2, Calendar, CalendarPlus,
  UserPlus, Search, Check, X, Mail, Star, Swords, ChevronDown, Settings,
  LogOut, Trash2, Medal, MapPin, Archive, Filter, MessageSquare,
} from "lucide-react";
import { GuildCard } from "@/components/guilds/GuildCard";
import { GuildEventCard } from "@/components/guilds/GuildEventCard";
import { CreatePostForm } from "@/components/posts/CreatePostForm";
import { PostCard } from "@/components/posts/PostCard";
import { Post } from "@/hooks/usePosts";
import { RankBadge } from "@/components/gamification/RankBadge";
import { LocationPickerMap, type PickedLocation } from "@/components/map/LocationPickerMap";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useDebounce } from "@/hooks/useDebounce";
import { AIGuildMatchmaker } from "@/components/guilds/AIGuildMatchmaker";
import { AIGuildIntelligence } from "@/components/guilds/AIGuildIntelligence";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Zone { id: string; name: string }
interface Guild {
  id: string; name: string; description: string | null;
  member_count: number | null; xp_total: number | null; level?: number;
  [key: string]: unknown
}
interface GuildMember {
  id: string; userId: string; role: string; image: string | null;
  profiles: { name: string | null; level: number | null; rank: string | null } | null
}
interface GuildEvent { id: string; event_type?: string; startTime?: string; start_date?: string; [key: string]: unknown }
interface UserGuild {
  guild_id: string; role: string;
  guilds: {
    id: string; name: string; description: string | null;
    member_count: number | null; xp_total: number | null; level: number; xp: number;
  }
}
interface UserSearchResult { id: string; name: string | null; email: string | null; image: string | null }
interface GuildInvitation {
  id: string; status: string; createdAt: string;
  guild: { id: string; name: string; description: string | null; logoUrl: string | null; _count: { members: number } };
  invitedBy: { id: string; name: string | null; image: string | null };
}


const ROLE_LABELS: Record<string, string> = { leader: "Leader", officer: "Officer", member: "Member" };
const ROLE_COLORS: Record<string, string> = {
  leader: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  officer: "bg-violet-500/10 text-violet-500 border-violet-500/20",
  member: "bg-muted text-muted-foreground",
};

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (res.status === 204) return undefined as T;
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

const useGuilds     = () => useQuery<Guild[]>({ queryKey: ["guilds"],      queryFn: () => apiFetch("/api/guilds") });
const useUserGuild  = () => useQuery<UserGuild | null>({ queryKey: ["user-guild"], queryFn: () => apiFetch("/api/guilds/user") });
const useSportZones = () => useQuery<Zone[]>({ queryKey: ["sport-zones"],  queryFn: () => apiFetch("/api/zones") });
const useGuildMembers = (id: string) => useQuery<GuildMember[]>({ queryKey: ["guild-members", id], queryFn: () => apiFetch(`/api/guilds/${id}/members`), enabled: !!id });
const useGuildEvents  = (id?: string) => useQuery<GuildEvent[]>({ queryKey: ["guild-events", id], queryFn: () => apiFetch(`/api/guilds/events?guildId=${id}`), enabled: !!id });

function useCreateGuild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string; zone_id?: string }) =>
      apiFetch<Guild>("/api/guilds", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["guilds"] }); qc.invalidateQueries({ queryKey: ["user-guild"] }); },
  });
}
function useLeaveGuild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (guildId: string) => apiFetch("/api/guilds/leave", { method: "POST", body: JSON.stringify({ guildId }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["user-guild"] }); qc.invalidateQueries({ queryKey: ["guilds"] }); },
  });
}
function useUpdateGuild(guildId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name?: string; description?: string }) =>
      apiFetch(`/api/guilds/${guildId}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["user-guild"] }); qc.invalidateQueries({ queryKey: ["guilds"] }); },
  });
}
function useDisbandGuild(guildId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch(`/api/guilds/${guildId}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["user-guild"] }); qc.invalidateQueries({ queryKey: ["guilds"] }); },
  });
}
function useUpdateMemberRole(guildId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: string }) =>
      apiFetch(`/api/guilds/${guildId}/members/${memberId}`, { method: "PATCH", body: JSON.stringify({ role }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guild-members", guildId] }),
  });
}
function useKickMember(guildId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) =>
      apiFetch(`/api/guilds/${guildId}/members/${memberId}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guild-members", guildId] }),
  });
}
function useCreateGuildEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiFetch("/api/guilds/events", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guild-events"] }),
  });
}
function useTransferLeadership(guildId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) =>
      apiFetch(`/api/guilds/${guildId}/members/${memberId}`, { method: "PATCH", body: JSON.stringify({ role: "LEADER" }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guild-members", guildId] });
      qc.invalidateQueries({ queryKey: ["user-guild"] });
    },
  });
}
function useGuildPosts(guildId: string) {
  return useQuery<Post[]>({
    queryKey: ["posts", guildId],
    queryFn: () => apiFetch(`/api/posts?guildId=${guildId}`),
    enabled: !!guildId,
  });
}
function useSendInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { guildId: string; userId: string }) =>
      apiFetch("/api/guilds/invitations", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guild-sent-invitations"] }),
  });
}
function useRespondInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: "ACCEPTED" | "DECLINED" }) =>
      apiFetch(`/api/guilds/invitations/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guild-invitations"] });
      qc.invalidateQueries({ queryKey: ["user-guild"] });
      qc.invalidateQueries({ queryKey: ["guilds"] });
    },
  });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MedalIcon({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-amber-400 text-lg">🥇</span>;
  if (rank === 2) return <span className="text-slate-400 text-lg">🥈</span>;
  if (rank === 3) return <span className="text-amber-600 text-lg">🥉</span>;
  return <span className="w-6 text-center text-sm font-bold text-muted-foreground">{rank}</span>;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const Guilds = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { options: eventTypes } = useCodeOptions("GUILD_EVENT_TYPE");
  const { options: guildRoleOptions } = useCodeOptions("GUILD_ROLE");

  // Dialog / modal state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createEventOpen,  setCreateEventOpen]  = useState(false);
  const [inviteOpen,       setInviteOpen]        = useState(false);
  const [disbandConfirm,   setDisbandConfirm]    = useState(false);

  // Invite dialog
  const [inviteSearch,   setInviteSearch]   = useState("");
  const [inviteSelected, setInviteSelected] = useState<UserSearchResult | null>(null);
  const debouncedInvite = useDebounce(inviteSearch, 400);

  // Create guild form
  const [newGuild, setNewGuild] = useState({ name: "", description: "", zone_id: "" });

  // Create event form
  const [newEvent, setNewEvent] = useState({ title: "", description: "", event_type: "meetup", start_date: "", max_participants: "", xp_reward: 50 });
  const [eventLocation, setEventLocation] = useState<PickedLocation | null>(null);

  // Settings form (pre-filled on mount)
  const [settingsName, setSettingsName]   = useState("");
  const [settingsDesc, setSettingsDesc]   = useState("");

  // Member filters
  const [memberSearch,     setMemberSearch]     = useState("");
  const [memberRoleFilter, setMemberRoleFilter] = useState<string>("all");

  // Event filters
  const [eventTypeFilter,   setEventTypeFilter]   = useState<string>("all");
  const [eventStatusFilter, setEventStatusFilter] = useState<"upcoming" | "archive">("upcoming");

  // Transfer leadership
  const [transferTarget,    setTransferTarget]    = useState<GuildMember | null>(null);


  // Queries
  const { data: guilds, isLoading }  = useGuilds();
  const { data: userGuild }          = useUserGuild();
  const { data: zones }              = useSportZones();
  const guildId                      = userGuild?.guilds?.id ?? "";
  const { data: guildEvents }                          = useGuildEvents(guildId);
  const { data: guildMembers = [] }                    = useGuildMembers(guildId);
  const { data: guildPosts = [], isLoading: postsLoading } = useGuildPosts(guildId);

  const { data: myInvitations = [] } = useQuery<GuildInvitation[]>({
    queryKey: ["guild-invitations"],
    queryFn: () => apiFetch("/api/guilds/invitations"),
  });
  const { data: inviteResults = [], isFetching: inviteSearching } = useQuery<UserSearchResult[]>({
    queryKey: ["user-search-invite", debouncedInvite],
    queryFn: () => apiFetch(`/api/users/search?q=${encodeURIComponent(debouncedInvite)}`),
    enabled: debouncedInvite.length >= 3,
  });

  // Mutations
  const createGuild    = useCreateGuild();
  const leaveGuild     = useLeaveGuild();
  const updateGuild    = useUpdateGuild(guildId);
  const disbandGuild   = useDisbandGuild(guildId);
  const updateRole     = useUpdateMemberRole(guildId);
  const kickMember     = useKickMember(guildId);
  const createEvent    = useCreateGuildEvent();
  const sendInvitation = useSendInvitation();
  const respondInv     = useRespondInvitation();
  const transferLeadership = useTransferLeadership(guildId);

  const myRole   = userGuild?.role ?? "";
  const isLeader  = myRole === "leader";
  const isOfficer = myRole === "officer";
  const canInvite = isLeader || isOfficer;
  const canManage = isLeader || isOfficer;

  // XP progress: every 1000 XP per level
  const guild       = userGuild?.guilds;
  const xpPerLevel  = (guild?.level ?? 1) * 1000;
  const xpProgress  = guild ? Math.min(100, ((guild.xp ?? 0) % xpPerLevel) / xpPerLevel * 100) : 0;

  // Sorted leaderboard
  const leaderboard = [...guildMembers].sort((a, b) => (b.profiles?.level ?? 0) - (a.profiles?.level ?? 0));

  // Filtered members
  const filteredMembers = guildMembers.filter((m) => {
    if (memberRoleFilter !== "all" && m.role !== memberRoleFilter) return false;
    if (memberSearch) {
      const q = memberSearch.toLowerCase();
      return (m.profiles?.name ?? "").toLowerCase().includes(q);
    }
    return true;
  });

  // Filtered events
  const filteredEvents = (guildEvents ?? []).filter((ev: GuildEvent) => {
    const startDate = (ev.startTime ?? ev.start_date) as string | undefined;
    const isPast = startDate ? new Date(startDate) < new Date() : false;
    if (eventStatusFilter === "upcoming" && isPast) return false;
    if (eventStatusFilter === "archive"  && !isPast) return false;
    if (eventTypeFilter !== "all" && ev.event_type !== eventTypeFilter) return false;
    return true;
  });

  // ── Handlers ──────────────────────────────────────────────────────────────

  function handleCreateGuild() {
    if (!newGuild.name) { toast({ title: t("guilds.nameRequired"), variant: "destructive" }); return; }
    createGuild.mutate({ name: newGuild.name, description: newGuild.description || undefined, zone_id: newGuild.zone_id || undefined }, {
      onSuccess: () => { setCreateDialogOpen(false); setNewGuild({ name: "", description: "", zone_id: "" }); toast({ title: t("guilds.guildCreated") }); },
    });
  }

  function handleCreateEvent() {
    if (!guildId || !newEvent.title || !newEvent.start_date) {
      toast({ title: t("guilds.missingInfo"), variant: "destructive" }); return;
    }
    createEvent.mutate({
      guild_id: guildId, title: newEvent.title, description: newEvent.description || null,
      event_type: newEvent.event_type, start_date: new Date(newEvent.start_date).toISOString(), end_date: null,
      location: eventLocation?.address ?? null,
      max_participants: newEvent.max_participants ? parseInt(newEvent.max_participants) : null,
      xp_reward: newEvent.xp_reward,
    }, {
      onSuccess: () => {
        setCreateEventOpen(false);
        setNewEvent({ title: "", description: "", event_type: "meetup", start_date: "", max_participants: "", xp_reward: 50 });
        setEventLocation(null);
        toast({ title: t("guilds.eventCreated") });
      },
    });
  }

  function handleSaveSettings() {
    updateGuild.mutate({ name: settingsName || undefined, description: settingsDesc || undefined }, {
      onSuccess: () => toast({ title: t("guilds.settingsSaved") }),
      onError: (e: any) => toast({ title: e.message, variant: "destructive" }),
    });
  }

  function handleDisband() {
    disbandGuild.mutate(undefined, {
      onSuccess: () => { setDisbandConfirm(false); toast({ title: t("guilds.disbandSuccess") }); },
      onError: (e: any) => toast({ title: e.message, variant: "destructive" }),
    });
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center shrink-0">
            <Shield className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("guilds.title")}</h1>
            <p className="text-muted-foreground">{t("guilds.subtitle")}</p>
          </div>
        </div>

        {!userGuild && (
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />{t("guilds.createGuild")}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle>{t("guilds.createNewGuild")}</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("guilds.guildNameLabel")}</label>
                  <Input value={newGuild.name} onChange={(e) => setNewGuild((p) => ({ ...p, name: e.target.value }))} placeholder={t("guilds.guildNamePlaceholder")} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("guilds.descriptionLabel")}</label>
                  <Textarea value={newGuild.description} onChange={(e) => setNewGuild((p) => ({ ...p, description: e.target.value }))} placeholder={t("guilds.descriptionPlaceholder")} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("guilds.sportZoneLabel")}</label>
                  <Select value={newGuild.zone_id} onValueChange={(v) => setNewGuild((p) => ({ ...p, zone_id: v }))}>
                    <SelectTrigger><SelectValue placeholder={t("guilds.selectZonePlaceholder")} /></SelectTrigger>
                    <SelectContent>{zones?.map((z) => <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Button onClick={handleCreateGuild} disabled={createGuild.isPending} className="w-full">
                  {createGuild.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}{t("guilds.createGuild")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {!userGuild && <AIGuildMatchmaker userHistory={{}} />}

      {/* ── In a guild: tabbed layout ── */}
      {userGuild?.guilds ? (
        <>
          {/* Guild identity bar */}
          <Card className="bg-gradient-to-r from-violet-500/10 to-violet-600/5 border-violet-500/20">
            <CardContent className="pt-5 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                  <Shield className="w-9 h-9 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-2xl font-heading font-bold truncate">{guild?.name}</h2>
                    <Badge variant="outline" className="text-amber-500 border-amber-500/30 shrink-0">
                      <Crown className="w-3 h-3 mr-1" />Lv {guild?.level ?? 1}
                    </Badge>
                    <Badge variant="outline" className={`${ROLE_COLORS[myRole]} shrink-0 capitalize`}>
                      {myRole === "leader" && <Crown className="w-3 h-3 mr-1" />}
                      {t(`guilds.role.${myRole}`) ?? myRole}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1 flex-wrap">
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{guild?.member_count} {t("guilds.members")}</span>
                    <span className="flex items-center gap-1"><Trophy className="w-3.5 h-3.5" />{(guild?.xp ?? 0).toLocaleString()} XP</span>
                  </div>
                  {/* XP progress bar */}
                  <div className="mt-2 space-y-1">
                    <Progress value={xpProgress} className="h-1.5" />
                    <p className="text-xs text-muted-foreground">
                      {t("guilds.xpToNextLevel", { current: ((guild?.xp ?? 0) % xpPerLevel).toLocaleString(), total: xpPerLevel.toLocaleString(), next: (guild?.level ?? 1) + 1 })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="flex flex-wrap h-auto gap-1 p-1">
              <TabsTrigger value="overview">{t("guilds.tabOverview")}</TabsTrigger>
              <TabsTrigger value="members">
                {t("guilds.tabMembers")}
                {guildMembers.length > 0 && (
                  <Badge variant="secondary" className="ml-1.5 text-xs px-1.5 py-0">{guildMembers.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="events">
                {t("guilds.tabEvents")}
                {(guildEvents?.length ?? 0) > 0 && (
                  <Badge variant="secondary" className="ml-1.5 text-xs px-1.5 py-0">{guildEvents!.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="leaderboard">{t("guilds.tabLeaderboard")}</TabsTrigger>
              <TabsTrigger value="community">
                <MessageSquare className="w-3.5 h-3.5 mr-1" />{t("guilds.tabCommunity")}
              </TabsTrigger>
              {isLeader && <TabsTrigger value="settings"><Settings className="w-3.5 h-3.5 mr-1" />{t("guilds.tabSettings")}</TabsTrigger>}
            </TabsList>

            {/* ── Overview ── */}
            <TabsContent value="overview" className="space-y-4 mt-0">
              <AIGuildIntelligence guildData={{ name: guild?.name, memberCount: guild?.member_count, level: guild?.level, xp: guild?.xp }} />
              
              {guild?.description && (
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-muted-foreground">{guild.description}</p>
                  </CardContent>
                </Card>
              )}

              {/* Stats grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { labelKey: "guilds.statsMembers", value: guild?.member_count ?? 0,             icon: <Users className="w-5 h-5 text-blue-500" /> },
                  { labelKey: "guilds.statsGuildXP", value: (guild?.xp ?? 0).toLocaleString(),    icon: <Trophy className="w-5 h-5 text-amber-500" /> },
                  { labelKey: "guilds.statsLevel",   value: guild?.level ?? 1,                    icon: <Star className="w-5 h-5 text-violet-500" /> },
                  { labelKey: "guilds.statsEvents",  value: guildEvents?.length ?? 0,             icon: <Calendar className="w-5 h-5 text-green-500" /> },
                ].map(({ labelKey, value, icon }) => (
                  <Card key={labelKey}>
                    <CardContent className="pt-4 pb-3 text-center">
                      <div className="flex justify-center mb-2">{icon}</div>
                      <p className="text-2xl font-bold font-heading">{value}</p>
                      <p className="text-xs text-muted-foreground">{t(labelKey)}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Quick actions */}
              <div className="flex flex-wrap gap-2">
                {canInvite && (
                  <Dialog open={inviteOpen} onOpenChange={(o) => { setInviteOpen(o); if (!o) { setInviteSearch(""); setInviteSelected(null); } }}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline"><UserPlus className="w-4 h-4 mr-2" />{t("guilds.inviteMember")}</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader><DialogTitle>{t("guilds.inviteMemberTo", { name: guild?.name })}</DialogTitle></DialogHeader>
                      <div className="space-y-4 pt-2">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input placeholder={t("guilds.searchUserPlaceholder")} value={inviteSearch} onChange={(e) => { setInviteSearch(e.target.value); setInviteSelected(null); }} className="pl-9" autoFocus />
                        </div>
                        {inviteSearching && <div className="flex justify-center py-3"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>}
                        {!inviteSearching && inviteResults.length > 0 && (
                          <div className="border border-border rounded-lg divide-y divide-border max-h-52 overflow-y-auto">
                            {inviteResults.map((u) => (
                              <button key={u.id}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-secondary/50 transition-colors ${inviteSelected?.id === u.id ? "bg-primary/10" : ""}`}
                                onClick={() => setInviteSelected(u)}
                              >
                                <Avatar className="w-8 h-8 shrink-0">
                                  <AvatarImage src={u.image ?? undefined} />
                                  <AvatarFallback className="text-xs">{u.name?.charAt(0) ?? "?"}</AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium truncate">{u.name ?? "—"}</p>
                                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                                </div>
                                {inviteSelected?.id === u.id && <Check className="w-4 h-4 text-primary shrink-0" />}
                              </button>
                            ))}
                          </div>
                        )}
                        {!inviteSearching && debouncedInvite.length >= 3 && inviteResults.length === 0 && (
                          <p className="text-sm text-muted-foreground text-center py-3">{t("guilds.noUsersFound")}</p>
                        )}
                        {debouncedInvite.length > 0 && debouncedInvite.length < 3 && (
                          <p className="text-xs text-muted-foreground text-center">{t("guilds.typeToSearch")}</p>
                        )}
                        <Button className="w-full" disabled={!inviteSelected || sendInvitation.isPending}
                          onClick={() => {
                            if (!inviteSelected || !guildId) return;
                            sendInvitation.mutate({ guildId, userId: inviteSelected.id }, {
                              onSuccess: () => { toast({ title: t("guilds.invitationSent", { name: inviteSelected.name ?? inviteSelected.email }) }); setInviteOpen(false); setInviteSearch(""); setInviteSelected(null); },
                              onError: (e: any) => toast({ title: e.message, variant: "destructive" }),
                            });
                          }}
                        >
                          {sendInvitation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UserPlus className="w-4 h-4 mr-2" />}
                          {inviteSelected ? t("guilds.sendInviteTo", { name: inviteSelected.name ?? inviteSelected.email }) : t("guilds.selectUserFirst")}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
                {!isLeader && (
                  <Button size="sm" variant="outline" className="text-destructive hover:text-destructive"
                    onClick={() => leaveGuild.mutate(guildId, { onSuccess: () => toast({ title: t("guilds.leftGuild") }) })}
                    disabled={leaveGuild.isPending}
                  >
                    {leaveGuild.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <LogOut className="w-4 h-4 mr-2" />}
                    {t("guilds.leaveGuild")}
                  </Button>
                )}
              </div>
            </TabsContent>

            {/* ── Members ── */}
            <TabsContent value="members" className="mt-0 space-y-3">
              {/* Filters */}
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-40">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    placeholder={t("guilds.searchMembersPlaceholder")}
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    className="pl-8 h-8 text-sm"
                  />
                </div>
                <Select value={memberRoleFilter} onValueChange={setMemberRoleFilter}>
                  <SelectTrigger className="h-8 text-xs w-32">
                    <SelectValue placeholder="All roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("guilds.allRoles")}</SelectItem>
                    {guildRoleOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    {t("guilds.tabMembers")} ({filteredMembers.length}{filteredMembers.length !== guildMembers.length ? ` of ${guildMembers.length}` : ""})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {filteredMembers.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">{t("guilds.noMembersFilter")}</p>
                  ) : filteredMembers.map((m) => (
                    <div key={m.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                      <Avatar className="w-10 h-10 shrink-0">
                        <AvatarImage src={m.image ?? undefined} />
                        <AvatarFallback>{m.profiles?.name?.charAt(0) ?? "?"}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium truncate">{m.profiles?.name ?? "Unknown"}</p>
                          <Badge variant="outline" className={`text-xs ${ROLE_COLORS[m.role]}`}>{t(`guilds.role.${m.role}`) ?? m.role}</Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          {m.profiles?.level != null && <span>Lv {m.profiles.level}</span>}
                          {m.profiles?.rank && <RankBadge rank={m.profiles.rank} size="sm" showLevel={false} />}
                        </div>
                      </div>
                      {/* Management actions */}
                      {canManage && m.role !== "leader" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost" className="w-8 h-8 shrink-0">
                              <ChevronDown className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {isLeader && m.role === "member" && (
                              <DropdownMenuItem onClick={() => updateRole.mutate({ memberId: m.id, role: "OFFICER" }, {
                                onSuccess: () => toast({ title: t("guilds.promoted", { name: m.profiles?.name }) }),
                              })}>
                                <Star className="w-4 h-4 mr-2 text-violet-500" />{t("guilds.promoteToOfficer")}
                              </DropdownMenuItem>
                            )}
                            {isLeader && m.role === "officer" && (
                              <DropdownMenuItem onClick={() => updateRole.mutate({ memberId: m.id, role: "MEMBER" }, {
                                onSuccess: () => toast({ title: t("guilds.demoted", { name: m.profiles?.name }) }),
                              })}>
                                <ChevronDown className="w-4 h-4 mr-2" />{t("guilds.demoteToMember")}
                              </DropdownMenuItem>
                            )}
                            {isLeader && (
                              <DropdownMenuItem onClick={() => setTransferTarget(m)}>
                                <Crown className="w-4 h-4 mr-2 text-amber-500" />{t("guilds.transferLeadershipTitle")}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="text-destructive focus:text-destructive"
                              onClick={() => kickMember.mutate(m.id, {
                                onSuccess: () => toast({ title: t("guilds.kicked", { name: m.profiles?.name }) }),
                                onError: (e: any) => toast({ title: e.message, variant: "destructive" }),
                              })}
                            >
                              <X className="w-4 h-4 mr-2" />{t("guilds.kickMember")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Transfer Leadership confirmation dialog */}
            <Dialog open={!!transferTarget} onOpenChange={(o) => { if (!o) setTransferTarget(null); }}>
              <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-500" />{t("guilds.transferLeadershipTitle")}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <p className="text-sm text-muted-foreground">
                    {t("guilds.transferConfirm", { guild: guild?.name, member: transferTarget?.profiles?.name ?? t("guilds.role.member") })}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline" className="flex-1"
                      onClick={() => setTransferTarget(null)}
                      disabled={transferLeadership.isPending}
                    >
                      {t("common.cancel")}
                    </Button>
                    <Button
                      className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
                      disabled={transferLeadership.isPending}
                      onClick={() => {
                        if (!transferTarget) return;
                        transferLeadership.mutate(transferTarget.id, {
                          onSuccess: () => {
                            setTransferTarget(null);
                            toast({ title: t("guilds.transferredTo", { name: transferTarget.profiles?.name ?? t("guilds.role.member") }) });
                          },
                          onError: (e: any) => toast({ title: e.message, variant: "destructive" }),
                        });
                      }}
                    >
                      {transferLeadership.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crown className="w-4 h-4 mr-2" />}
                      {t("guilds.transfer")}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* ── Events ── */}
            <TabsContent value="events" className="space-y-4 mt-0">
              {/* Filters row */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg border border-border p-1">
                  <Button
                    size="sm" variant={eventStatusFilter === "upcoming" ? "default" : "ghost"}
                    className="h-7 px-3 text-xs"
                    onClick={() => setEventStatusFilter("upcoming")}
                  >
                    <Calendar className="w-3.5 h-3.5 mr-1" />{t("guilds.eventUpcoming")}
                  </Button>
                  <Button
                    size="sm" variant={eventStatusFilter === "archive" ? "default" : "ghost"}
                    className="h-7 px-3 text-xs"
                    onClick={() => setEventStatusFilter("archive")}
                  >
                    <Archive className="w-3.5 h-3.5 mr-1" />{t("guilds.eventArchive")}
                  </Button>
                </div>
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                  <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
                    <SelectTrigger className="h-8 text-xs w-36">
                      <SelectValue placeholder="All types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("guilds.allTypes")}</SelectItem>
                      {eventTypes.map((et) => (
                        <SelectItem key={et.value} value={et.value}>{et.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {isLeader && (
                  <div className="ml-auto">
                    <Dialog open={createEventOpen} onOpenChange={setCreateEventOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm"><CalendarPlus className="w-4 h-4 mr-2" />{t("guilds.createEvent")}</Button>
                      </DialogTrigger>
                    <DialogContent className="w-full max-w-lg sm:max-w-2xl max-h-[90dvh] flex flex-col p-0">
                      <DialogHeader className="px-4 pt-4 pb-2 sm:px-6 sm:pt-6 shrink-0">
                        <DialogTitle>{t("guilds.createGuildEvent")}</DialogTitle>
                      </DialogHeader>
                      <div className="flex-1 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-6 space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">{t("guilds.eventTitleLabel")}</label>
                          <Input value={newEvent.title} onChange={(e) => setNewEvent((p) => ({ ...p, title: e.target.value }))} placeholder={t("guilds.eventTitlePlaceholder")} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium">{t("guilds.eventTypeLabel")}</label>
                            <Select value={newEvent.event_type} onValueChange={(v) => setNewEvent((p) => ({ ...p, event_type: v }))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>{eventTypes.map((t_obj) => <SelectItem key={t_obj.value} value={t_obj.value}>{t_obj.label}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium">{t("guilds.xpRewardLabel")}</label>
                            <Input type="number" min={0} value={newEvent.xp_reward} onChange={(e) => setNewEvent((p) => ({ ...p, xp_reward: parseInt(e.target.value) || 0 }))} />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium">{t("guilds.dateTimeLabel")}</label>
                            <Input type="datetime-local" value={newEvent.start_date} onChange={(e) => setNewEvent((p) => ({ ...p, start_date: e.target.value }))} />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium">{t("guilds.maxParticipantsLabel")}</label>
                            <Input type="number" min={1} value={newEvent.max_participants} onChange={(e) => setNewEvent((p) => ({ ...p, max_participants: e.target.value }))} placeholder={t("guilds.unlimited")} />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">{t("guilds.locationLabel")}</label>
                          <LocationPickerMap value={eventLocation} onChange={setEventLocation} height="200px" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium">{t("guilds.descriptionLabel")}</label>
                          <Textarea value={newEvent.description} onChange={(e) => setNewEvent((p) => ({ ...p, description: e.target.value }))} placeholder={t("guilds.eventDetailsPlaceholder")} rows={3} />
                        </div>
                        <Button onClick={handleCreateEvent} disabled={createEvent.isPending} className="w-full">
                          {createEvent.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}{t("guilds.createEvent")}
                        </Button>
                      </div>
                    </DialogContent>
                    </Dialog>
                  </div>
                )}
              </div>

              {/* Events grid */}
              {filteredEvents.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-muted-foreground">
                    {eventStatusFilter === "archive" ? (
                      <>
                        <Archive className="w-10 h-10 mx-auto mb-3 opacity-40" />
                        <p>{t("guilds.noArchivedEvents")}</p>
                      </>
                    ) : (
                      <>
                        <Calendar className="w-10 h-10 mx-auto mb-3 opacity-40" />
                        <p>{t("guilds.noUpcomingEvents")}</p>
                      </>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredEvents.map((ev) => <GuildEventCard key={ev.id as string} event={ev} />)}
                </div>
              )}
            </TabsContent>

            {/* ── Leaderboard ── */}
            <TabsContent value="leaderboard" className="mt-0">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Medal className="w-4 h-4 text-amber-500" />{t("guilds.memberLeaderboard")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {leaderboard.map((m, i) => (
                    <div key={m.id} className={`flex items-center gap-3 p-2 rounded-lg ${i < 3 ? "bg-muted/40" : ""}`}>
                      <div className="w-8 flex items-center justify-center shrink-0">
                        <MedalIcon rank={i + 1} />
                      </div>
                      <Avatar className="w-9 h-9 shrink-0">
                        <AvatarImage src={m.image ?? undefined} />
                        <AvatarFallback className="text-xs">{m.profiles?.name?.charAt(0) ?? "?"}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{m.profiles?.name ?? "Unknown"}</p>
                        {m.profiles?.rank && (
                          <p className="text-xs text-muted-foreground">{m.profiles.rank}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold">Lv {m.profiles?.level ?? 1}</p>
                        <Badge variant="outline" className={`text-xs ${ROLE_COLORS[m.role]}`}>{t(`guilds.role.${m.role}`) ?? m.role}</Badge>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Community ── */}
            <TabsContent value="community" className="space-y-4 mt-0">
              <CreatePostForm guildId={guildId} />
              {postsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-7 h-7 animate-spin text-primary" />
                </div>
              ) : guildPosts.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-40" />
                    <p>{t("guilds.noPostsYet")}</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {guildPosts.map((post) => <PostCard key={post.id} post={post} />)}
                </div>
              )}
            </TabsContent>

            {/* ── Settings (leader only) ── */}
            {isLeader && (
              <TabsContent value="settings" className="space-y-4 mt-0">
                <Card>
                  <CardHeader><CardTitle className="text-base">{t("guilds.guildSettings")}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t("guilds.guildNameLabel")}</label>
                      <Input
                        value={settingsName || guild?.name || ""}
                        onChange={(e) => setSettingsName(e.target.value)}
                        placeholder={guild?.name}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t("guilds.descriptionLabel")}</label>
                      <Textarea
                        value={settingsDesc || guild?.description || ""}
                        onChange={(e) => setSettingsDesc(e.target.value)}
                        placeholder={t("guilds.descriptionPlaceholder")}
                        rows={3}
                      />
                    </div>
                    <Button onClick={handleSaveSettings} disabled={updateGuild.isPending}>
                      {updateGuild.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{t("guilds.saveChanges")}
                    </Button>
                  </CardContent>
                </Card>

                <Separator />

                <Card className="border-destructive/40">
                  <CardHeader><CardTitle className="text-base text-destructive">{t("guilds.dangerZone")}</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {t("guilds.disbandDesc")}
                    </p>
                    {!disbandConfirm ? (
                      <Button variant="destructive" onClick={() => setDisbandConfirm(true)}>
                        <Trash2 className="w-4 h-4 mr-2" />{t("guilds.disbandGuild")}
                      </Button>
                    ) : (
                      <div className="flex gap-2 items-center">
                        <p className="text-sm text-destructive font-medium">{t("guilds.areYouSure")}</p>
                        <Button variant="destructive" size="sm" onClick={handleDisband} disabled={disbandGuild.isPending}>
                          {disbandGuild.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : t("guilds.yesDisband")}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setDisbandConfirm(false)}>{t("common.cancel")}</Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </>
      ) : (
        /* ── Not in a guild: Discover + Invitations tabs ── */
        <Tabs defaultValue={myInvitations.length > 0 ? "invitations" : "discover"} className="space-y-4">
          <TabsList>
            <TabsTrigger value="discover">
              <Swords className="w-4 h-4 mr-2" />{t("guilds.tabDiscover")}
            </TabsTrigger>
            <TabsTrigger value="invitations">
              <Mail className="w-4 h-4 mr-2" />{t("guilds.tabInvitations")}
              {myInvitations.length > 0 && (
                <Badge className="ml-1.5 text-xs px-1.5 py-0 bg-primary text-primary-foreground">{myInvitations.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── Discover ── */}
          <TabsContent value="discover" className="mt-0">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : guilds?.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Shield className="w-12 h-12 mx-auto mb-4 opacity-40" />
                  <p>{t("guilds.noGuilds")}</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {guilds?.map((g) => <GuildCard key={g.id} guild={g} />)}
              </div>
            )}
          </TabsContent>

          {/* ── Invitations ── */}
          <TabsContent value="invitations" className="mt-0">
            {myInvitations.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Mail className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p>{t("guilds.noPendingInvitations")}</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {myInvitations.map((inv) => (
                  <Card key={inv.id} className="border-l-4 border-l-primary">
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Shield className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold">{inv.guild.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {t("guilds.invitedBy", { name: inv.invitedBy.name ?? "?" })}
                            {" · "}{inv.guild._count.members} {t("guilds.members")}
                          </p>
                          {inv.guild.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{inv.guild.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button size="sm" disabled={respondInv.isPending}
                            onClick={() => respondInv.mutate({ id: inv.id, status: "ACCEPTED" }, {
                              onSuccess: () => toast({ title: t("guilds.joinedGuild", { name: inv.guild.name }) }),
                              onError: (e: any) => toast({ title: e.message, variant: "destructive" }),
                            })}
                          >
                            <Check className="w-4 h-4 sm:mr-1" /><span className="hidden sm:inline">{t("guilds.accept")}</span>
                          </Button>
                          <Button size="sm" variant="outline" disabled={respondInv.isPending}
                            onClick={() => respondInv.mutate({ id: inv.id, status: "DECLINED" }, {
                              onSuccess: () => toast({ title: t("guilds.invitationDeclined") }),
                            })}
                          >
                            <X className="w-4 h-4 sm:mr-1" /><span className="hidden sm:inline">{t("guilds.decline")}</span>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default Guilds;
