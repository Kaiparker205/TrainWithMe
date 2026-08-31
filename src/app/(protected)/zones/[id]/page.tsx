"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Users, Trophy, ArrowLeft, Dumbbell, Crown,
  LogIn, LogOut, Sparkles, Maximize2, MapPin, UserPlus, MessageCircle, Loader2, Pencil, Flag,
} from "lucide-react";
import { type AvatarAnimation } from "@/components/avatar/Avatar3D";
import { setAvatarSkin } from "@/lib/avatarSkinStore";
import GymSpace3D from "@/components/zones/GymSpace3D";
import OutdoorField3D from "@/components/zones/OutdoorField3D";
import BoxingRing3D from "@/components/zones/BoxingRing3D";
import SwimmingPool3D from "@/components/zones/SwimmingPool3D";
import ForestTrail3D from "@/components/zones/ForestTrail3D";
import Beach3D from "@/components/zones/Beach3D";
import RunningTrack3D from "@/components/zones/RunningTrack3D";
import { GuildCard } from "@/components/guilds/GuildCard";
import { TrainingPartnerChat } from "@/components/partners/TrainingPartnerChat";
import { AIZoneAudit } from "@/components/zones/AIZoneAudit";
import { ZoneParticipation } from "@/components/zones/ZoneParticipation";
import { ZoneChat } from "@/components/zones/ZoneChat";
import type { OtherPlayer } from "@/components/zones/OtherPlayers";
import dynamic from "next/dynamic";
import { toast } from "sonner";

const TrainingMap = dynamic(() => import("@/components/map/TrainingMap"), { ssr: false });
const LocationPickerMap = dynamic(
  () => import("@/components/map/LocationPickerMap").then((m) => m.LocationPickerMap),
  { ssr: false }
);

// ─── Types ────────────────────────────────────────────────────────────────────

interface Zone {
  id: string; name: string; description: string | null;
  category: string; member_count: number | null;
  latitude: number | null; longitude: number | null; address: string | null;
  creatorId: string | null;
  qrCode: string | null;
  startDate: string | null; endDate: string | null;
  trainingArea: string | null;
}
interface ZoneMember {
  id: string;
  userId: string;
  user: { profile: { name: string | null; avatarUrl: string | null; level: number | null; rank: Rank | string | null } | null } | null;
}
interface Rank { id: string; name: string; minLevel: number; badge3DModelUrl: string | null }
interface Profile {
  userId: string; name: string | null; level: number | null; rank: Rank | string | null;
}
interface Guild { id: string; name: string; description: string | null; [key: string]: unknown }

interface Partner {
  id: string;
  status: string;
  isInitiator: boolean;
  partner: { id: string; name: string | null; image: string | null; level: number; rank: Rank | string };
}

interface TrainingLocation {
  id: string; name: string; description: string | null;
  category: string; latitude: number; longitude: number;
  address: string | null; rating: number;
}

interface PresenceEntry {
  userId: string; name: string; avatarUrl: string | null; skin: string; lastActiveAt: string;
}

const rankName = (rank: Rank | string | null | undefined, fallback: string): string =>
  rank == null ? fallback : typeof rank === "object" ? rank.name : rank;

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

const useZoneById    = (id: string) => useQuery<Zone>({ queryKey: ["zone", id], queryFn: () => apiFetch(`/api/zones/${id}`), enabled: !!id, refetchInterval: 15000 });
const useZoneMembers  = (id: string) => useQuery<ZoneMember[]>({ queryKey: ["zone-members", id], queryFn: () => apiFetch(`/api/zones/members?zoneId=${id}`), enabled: !!id, refetchInterval: 10000 });
const useIsZoneMember = (id: string) => useQuery<boolean>({ queryKey: ["zone-membership", id], queryFn: () => apiFetch(`/api/zones/membership?zoneId=${id}`), enabled: !!id });
const useProfile      = () => useQuery<Profile>({ queryKey: ["profile"], queryFn: () => apiFetch("/api/profile") });
const useSavedAvatar  = () => useQuery<{ animation?: string; skin?: string } | null>({ queryKey: ["user-avatar"], queryFn: () => apiFetch("/api/profile/avatar") });
const useGuilds       = (zoneId?: string) => useQuery<Guild[]>({ queryKey: ["guilds", zoneId], queryFn: () => apiFetch(`/api/guilds${zoneId ? `?zoneId=${zoneId}` : ""}`) });
const useMyPartners   = () => useQuery<Partner[]>({ queryKey: ["my-partners"], queryFn: () => apiFetch("/api/partners") });
const useTrainingLocations = () => useQuery<TrainingLocation[]>({ queryKey: ["locations-zone"], queryFn: () => apiFetch("/api/locations") });
const useZonePresence = (id: string, enabled: boolean) => useQuery<PresenceEntry[]>({
  queryKey: ["zone-presence", id],
  queryFn: () => apiFetch(`/api/zones/${id}/presence`),
  enabled: enabled && !!id,
  refetchInterval: 5000,
});

function useZoneHeartbeat(zoneId: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled || !zoneId) return;
    const ping = () => { apiFetch(`/api/zones/${zoneId}/presence`, { method: "POST" }).catch(() => {}); };
    ping();
    const interval = setInterval(ping, 10000);
    return () => clearInterval(interval);
  }, [zoneId, enabled]);
}

function useJoinZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zoneId: string) => apiFetch(`/api/zones/join`, { method: "POST", body: JSON.stringify({ zoneId }) }),
    onSuccess: (_, zoneId) => { qc.invalidateQueries({ queryKey: ["zone-membership", zoneId] }); qc.invalidateQueries({ queryKey: ["zone", zoneId] }); },
  });
}

function useLeaveZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zoneId: string) => apiFetch(`/api/zones/leave`, { method: "POST", body: JSON.stringify({ zoneId }) }),
    onSuccess: (_, zoneId) => { qc.invalidateQueries({ queryKey: ["zone-membership", zoneId] }); qc.invalidateQueries({ queryKey: ["zone", zoneId] }); },
  });
}

function useInvitePartnerToZone() {
  return useMutation({
    mutationFn: ({ zoneId, partnerId }: { zoneId: string; partnerId: string }) =>
      apiFetch("/api/zones/invite", { method: "POST", body: JSON.stringify({ zoneId, partnerId }) }),
  });
}

function useUpdateZoneLocation(zoneId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { latitude: number; longitude: number; address: string }) =>
      apiFetch(`/api/zones/${zoneId}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zone", zoneId] }),
  });
}

function useEndZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zoneId: string) =>
      apiFetch(`/api/zones/${zoneId}`, { method: "PATCH", body: JSON.stringify({ endDate: new Date().toISOString() }) }),
    onSuccess: (_, zoneId) => qc.invalidateQueries({ queryKey: ["zone", zoneId] }),
  });
}

// ─── 3D environment helpers ───────────────────────────────────────────────────

// Fallback for zones created before the training area picker existed
const areaFromCategory = (category: string): string => {
  switch (category) {
    case "outdoor_sports":
    case "team_sports": return "outdoor_field";
    case "combat_sports": return "boxing_ring";
    default: return "gym";
  }
};

const get3DEnvironment = (area: string, props: Record<string, unknown>) => {
  switch (area) {
    case "outdoor_field": return <OutdoorField3D {...props} />;
    case "boxing_ring": return <BoxingRing3D {...props} />;
    case "swimming_pool": return <SwimmingPool3D {...props} />;
    case "forest": return <ForestTrail3D {...props} />;
    case "beach": return <Beach3D {...props} />;
    case "running_track": return <RunningTrack3D {...props} />;
    default: return <GymSpace3D {...props} />;
  }
};

const getEnvironmentName = (area: string, t: TFunction) => {
  switch (area) {
    case "outdoor_field": return t("zones.outdoorField");
    case "boxing_ring": return t("zones.boxingRing");
    case "swimming_pool": return t("zones.swimmingPool", "Swimming Pool");
    case "forest": return t("zones.forest", "Forest");
    case "beach": return t("zones.beach", "Beach");
    case "running_track": return t("zones.runningTrack", "Running Track");
    default: return t("zones.gym");
  }
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const ZoneDetail = () => {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const { data: zone, isLoading: zoneLoading } = useZoneById(id);
  const { data: members, isLoading: membersLoading } = useZoneMembers(id);
  const { data: isMember } = useIsZoneMember(id);
  const { data: profile } = useProfile();
  const { data: savedAvatar } = useSavedAvatar();
  const { data: presence } = useZonePresence(id, !!isMember);
  useZoneHeartbeat(id, !!isMember);

  // Feed the saved skin to every 3D scene on this page
  useEffect(() => {
    if (savedAvatar?.skin) setAvatarSkin(savedAvatar.skin);
  }, [savedAvatar?.skin]);
  const { data: guilds } = useGuilds(id);
  const { data: partners } = useMyPartners();
  const { data: locations } = useTrainingLocations();
  const joinZone = useJoinZone();
  const leaveZone = useLeaveZone();
  const invitePartner = useInvitePartnerToZone();
  const endZone = useEndZone();

  const [showFullGym, setShowFullGym] = useState(false);
  const [chatPartnership, setChatPartnership] = useState<Partner | null>(null);
  const [editLocationOpen, setEditLocationOpen] = useState(false);
  const [pickedLocation, setPickedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [endZoneOpen, setEndZoneOpen] = useState(false);

  // Mock data for new features
  const mockActivities = [
    { id: 1, user: "Zakaria El Alami", action: t("zones.activity.finishedWorkout", "finished a Heavy Bag session"), time: "2m ago", type: "workout" },
    { id: 2, user: "Anas El Kessioui", action: t("zones.activity.reachedLevel", "reached Level 6"), time: "15m ago", type: "level" },
    { id: 3, user: "Karim Benchrif", action: t("zones.activity.joinedZone", "joined the Gym Zone"), time: "1h ago", type: "join" },
  ];

  const updateLocation = useUpdateZoneLocation(id);

  const acceptedPartners = (partners ?? []).filter((p) => p.status === "ACCEPTED");

  const handleJoinZone = async () => {
    try { await joinZone.mutateAsync(id); toast.success(t("zones.welcomeToast", "Welcome to the zone!")); }
    catch { toast.error(t("zones.joinFailedToast", "Failed to join zone")); }
  };

  const handleLeaveZone = async () => {
    try { await leaveZone.mutateAsync(id); toast.success(t("zones.leftToast", "Left the zone")); }
    catch { toast.error(t("zones.leaveFailedToast", "Failed to leave zone")); }
  };

  const handleEndZone = async () => {
    try {
      await endZone.mutateAsync(id);
      toast.success(t("zones.endedToast", "Zone ended"));
      setEndZoneOpen(false);
    } catch {
      toast.error(t("zones.endFailedToast", "Failed to end zone"));
    }
  };

  const handleInvitePartner = async (partnerId: string, partnerName: string | null) => {
    try {
      await invitePartner.mutateAsync({ zoneId: id, partnerId });
      toast.success(t("zones.partnerInvited", { name: partnerName ?? t("zones.partner") }));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to invite partner");
    }
  };

  if (zoneLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!zone) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-heading font-bold">{t("zones.notFound", "Zone not found")}</h2>
        <Link href="/zones">
          <Button variant="outline" className="mt-4"><ArrowLeft className="w-4 h-4 mr-2" />{t("zones.backToZones", "Back to Zones")}</Button>
        </Link>
      </div>
    );
  }

  const isCreator = zone.creatorId != null && zone.creatorId === profile?.userId;
  const isEnded = !!zone.endDate && new Date() > new Date(zone.endDate);
  const trainingArea = zone.trainingArea || areaFromCategory(zone.category);

  const getCategoryAnimation = (category: string): AvatarAnimation => {
    switch (category) {
      case "combat_sports": return "Jab Cross";
      case "outdoor_sports":
      case "team_sports": return "Standard Walk";
      default: return "Jump Push Up";
    }
  };

  // Everyone else currently active in the zone (excluding me), rendered as static presence avatars in the 3D space
  const otherPlayers: OtherPlayer[] = (presence ?? [])
    .filter((p) => p.userId !== profile?.userId)
    .map((p) => ({ userId: p.userId, name: p.name, skin: p.skin }));

  const activeUserIds = new Set((presence ?? []).map((p) => p.userId));

  const avatarProps = {
    // Signature move chosen in the profile (3D Avatar tab), else the zone's default
    animation: (savedAvatar?.animation as AvatarAnimation) ?? getCategoryAnimation(zone.category),
    headFollow: true,
    userName: profile?.name ?? t("zones.athlete", "Athlete"),
    otherPlayers,
  };

  // Build zone marker for map (if it has coordinates)
  const zoneMarkers = zone.latitude && zone.longitude ? [{
    id: zone.id,
    name: zone.name,
    description: zone.description,
    category: zone.category,
    latitude: zone.latitude,
    longitude: zone.longitude,
    address: zone.address,
    member_count: zone.member_count,
  }] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/zones">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Dumbbell className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-heading font-bold">{zone.name}</h1>
              <Badge variant={isEnded ? "secondary" : "default"}>
                {isEnded ? t("zones.ended", "Ended") : t("zones.active", "Active")}
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1">{zone.description}</p>
            {(zone.startDate || zone.endDate) && (
              <p className="text-xs text-muted-foreground mt-1">
                {zone.startDate ? new Date(zone.startDate).toLocaleDateString() : "—"}
                {" → "}
                {zone.endDate ? new Date(zone.endDate).toLocaleDateString() : "—"}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Users className="w-4 h-4 mr-2" />{t("zones.memberCount", { count: zone.member_count ?? 0 })}
          </Badge>
          {isCreator && !isEnded && (
            <Dialog open={endZoneOpen} onOpenChange={setEndZoneOpen}>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-1.5">
                  <Flag className="w-3.5 h-3.5" />{t("zones.endZone", "End Zone")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                  <DialogTitle>{t("zones.endZoneConfirmTitle", "End this zone?")}</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  {t(
                    "zones.endZoneConfirmDesc",
                    'This marks "{{name}}" as ended for everyone. Members will no longer be able to check in or train here, but the zone and its history stay visible.',
                    { name: zone.name }
                  )}
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setEndZoneOpen(false)}>
                    {t("common.cancel", "Cancel")}
                  </Button>
                  <Button variant="destructive" disabled={endZone.isPending} onClick={handleEndZone}>
                    {endZone.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    <Flag className="w-4 h-4 mr-2" />{t("zones.endZone", "End Zone")}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* 3D Training Space */}
      {isMember && (
        <Card className="bg-card border-border overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-heading flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-primary" />
              {t("zones.training")} — {getEnvironmentName(trainingArea, t)}
              {otherPlayers.length > 0 && (
                <Badge variant="outline" className="ml-2 border-green-500/40 text-green-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse mr-1.5" />
                  {t("zones.othersHere", "{{count}} here now", { count: otherPlayers.length })}
                </Badge>
              )}
            </CardTitle>
            <Dialog open={showFullGym} onOpenChange={setShowFullGym}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm"><Maximize2 className="w-4 h-4 mr-2" />{t("zones.fullscreen", "Fullscreen")}</Button>
              </DialogTrigger>
              <DialogContent className="max-w-6xl h-[80vh]">
                <DialogHeader>
                  <DialogTitle className="font-heading">{zone.name} — {getEnvironmentName(trainingArea, t)}</DialogTitle>
                </DialogHeader>
                <div className="flex-1 h-full min-h-[500px]">{get3DEnvironment(trainingArea, avatarProps)}</div>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] rounded-lg overflow-hidden">{get3DEnvironment(trainingArea, avatarProps)}</div>
          </CardContent>
        </Card>
      )}

      <AIZoneAudit zoneData={{ name: zone.name, category: zone.category, description: zone.description }} />

      {/* QR Participation */}
      <ZoneParticipation
        zoneId={zone.id}
        zoneName={zone.name}
        qrCode={zone.qrCode}
        isCreator={isCreator}
        isEnded={isEnded}
        currentUserId={profile?.userId}
      />

      {/* Zone Map */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />
            {t("zones.mapTitle", "Zone Map & Training Locations")}
          </CardTitle>
          {isCreator && (
            <Dialog open={editLocationOpen} onOpenChange={(open) => {
              setEditLocationOpen(open);
              if (open) {
                setPickedLocation(
                  zone.latitude && zone.longitude
                    ? { lat: zone.latitude, lng: zone.longitude, address: zone.address ?? "" }
                    : null
                );
              }
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Pencil className="w-3.5 h-3.5 mr-1.5" />
                  {t("zones.editLocation", "Edit Location")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                  <DialogTitle>{t("zones.setZoneLocation", "Set Zone Location")}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <p className="text-sm text-muted-foreground">
                    {t("zones.setLocationHint", "Click the map to pin the zone's location. This helps others find it in \"Near You\" suggestions.")}
                  </p>
                  <LocationPickerMap
                    value={pickedLocation}
                    onChange={setPickedLocation}
                    height="260px"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setEditLocationOpen(false)}>
                    {t("common.cancel", "Cancel")}
                  </Button>
                  <Button
                    disabled={!pickedLocation || updateLocation.isPending}
                    onClick={async () => {
                      if (!pickedLocation) return;
                      try {
                        await updateLocation.mutateAsync({
                          latitude: pickedLocation.lat,
                          longitude: pickedLocation.lng,
                          address: pickedLocation.address,
                        });
                        toast.success(t("zones.locationSaved", "Location saved!"));
                        setEditLocationOpen(false);
                      } catch {
                        toast.error(t("zones.locationSaveFailed", "Failed to save location"));
                      }
                    }}
                  >
                    {updateLocation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {t("common.save", "Save")}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-[300px]">
            <TrainingMap
              locations={locations ?? []}
              zones={zoneMarkers}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Avatar card */}
        <Card className="lg:col-span-1 bg-gradient-to-br from-primary/10 via-card to-accent/10 border-border overflow-hidden">
          <CardHeader>
            <CardTitle className="font-heading flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />{t("zones.yourAvatar", "Your Avatar")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <p className="font-heading font-bold text-lg">{profile?.name ?? t("zones.athlete", "Athlete")}</p>
              <div className="flex items-center justify-center gap-2 mt-1">
                <Badge variant="secondary">{t("zones.lvl", "Level")} {profile?.level ?? 1}</Badge>
                <Badge className="bg-primary/20 text-primary">{rankName(profile?.rank, t("gamification.rankBronze", "Bronze"))}</Badge>
              </div>
            </div>

            {/* Enhanced CTA */}
            {isMember && (
              <div className="pt-2">
                <Button 
                  className="w-full h-12 text-lg font-heading shadow-lg shadow-primary/20 group relative overflow-hidden"
                  onClick={() => setShowFullGym(true)}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_auto] animate-gradient group-hover:scale-105 transition-transform" />
                  <div className="relative flex items-center justify-center gap-2">
                    <LogIn className="w-5 h-5 animate-pulse" />
                    {t("zones.startTraining", "Start Training Now")}
                  </div>
                </Button>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                    {Math.floor(Math.random() * 5) + 2} {t("zones.trainingNow", "Athletes Training Now")}
                  </span>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Link href="/profile" className="flex-1">
                <Button variant="outline" className="w-full">
                  <Sparkles className="w-4 h-4 mr-2" />{t("zones.customizeInProfile", "Customize in Profile")}
                </Button>
              </Link>
              {isMember ? (
                <Button variant="destructive" onClick={handleLeaveZone} disabled={leaveZone.isPending}>
                  <LogOut className="w-4 h-4 mr-2" />{t("zones.leave", "Leave")}
                </Button>
              ) : (
                <Button onClick={handleJoinZone} disabled={joinZone.isPending}>
                  <LogIn className="w-4 h-4 mr-2" />{t("zones.enterZone", "Enter Zone")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Members / Guilds / Partners */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="members" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-secondary">
              <TabsTrigger value="members"><Users className="w-4 h-4 mr-2" />{t("zones.membersTab", "Members")} ({members?.length ?? 0})</TabsTrigger>
              <TabsTrigger value="chat"><MessageCircle className="w-4 h-4 mr-2" />{t("zones.chatTab", "Chat")}</TabsTrigger>
              <TabsTrigger value="guilds"><Crown className="w-4 h-4 mr-2" />{t("zones.guildsTab", "Guilds")} ({guilds?.length ?? 0})</TabsTrigger>
              <TabsTrigger value="partners"><UserPlus className="w-4 h-4 mr-2" />{t("zones.partnersTab", "Partners")} ({acceptedPartners.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="members" className="mt-4">
              <Card className="bg-card border-border">
                <CardHeader><CardTitle className="font-heading text-lg">{t("zones.zoneMembers", "Zone Members")}</CardTitle></CardHeader>
                <CardContent>
                  {membersLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : members && members.length > 0 ? (
                    <ScrollArea className="h-[400px]">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {members.map((member) => {
                          const isLive = activeUserIds.has(member.userId);
                          return (
                            <div key={member.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors group relative">
                              <div className="relative">
                                <Avatar className="h-12 w-12 border-2 border-transparent group-hover:border-primary/50 transition-all">
                                  <AvatarImage src={member.user?.profile?.avatarUrl ?? ""} />
                                  <AvatarFallback className="bg-primary/10 text-primary">{member.user?.profile?.name?.charAt(0) ?? "A"}</AvatarFallback>
                                </Avatar>
                                {isLive && (
                                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-background animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium truncate">{member.user?.profile?.name ?? t("zones.athlete", "Athlete")}</p>
                                  {isLive && <Badge variant="outline" className="text-[8px] h-3 px-1 border-green-500/50 text-green-500 uppercase font-bold">{t("zones.live", "Live")}</Badge>}
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-xs">{t("zones.lvl", "Lvl")} {member.user?.profile?.level ?? 1}</Badge>
                                  <span className="text-xs text-muted-foreground">{rankName(member.user?.profile?.rank, t("gamification.rankBronze", "Bronze"))}</span>
                                </div>
                              </div>
                              <Trophy className="w-4 h-4 text-primary/50 group-hover:text-primary transition-colors" />
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>{t("zones.noMembers", "No members yet. Be the first to join!")}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="chat" className="mt-4">
              {isMember ? (
                <ZoneChat zoneId={id} />
              ) : (
                <Card className="bg-card border-border">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>{t("zones.chatJoinRequired", "Join the zone to chat with its members.")}</p>
                    <Button onClick={handleJoinZone} disabled={joinZone.isPending} className="mt-4">
                      <LogIn className="w-4 h-4 mr-2" />{t("zones.enterZone", "Enter Zone")}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="guilds" className="mt-4">
              {guilds && guilds.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {guilds.map((guild) => <GuildCard key={guild.id} guild={guild} />)}
                </div>
              ) : (
                <Card className="bg-card border-border">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Crown className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>{t("zones.noGuilds", "No guilds in this zone yet.")}</p>
                    <Link href="/guilds">
                      <Button variant="outline" className="mt-4">{t("zones.createGuild", "Create a Guild")}</Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Training Partners tab */}
            <TabsContent value="partners" className="mt-4">
              {chatPartnership ? (
                <Card className="bg-card border-border h-[500px] flex flex-col overflow-hidden">
                  <CardHeader className="pb-2 flex flex-row items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => setChatPartnership(null)}>
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <CardTitle className="text-base font-heading">
                      {t("zones.chatWith", { name: chatPartnership.partner.name })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 p-0 overflow-hidden">
                    <TrainingPartnerChat
                      partnershipId={chatPartnership.id}
                      partnerName={chatPartnership.partner.name}
                      partnerImage={chatPartnership.partner.image}
                    />
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="font-heading text-lg flex items-center gap-2">
                      <UserPlus className="w-5 h-5 text-primary" />
                      {t("zones.trainingPartners", "Training Partners")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {acceptedPartners.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>{t("zones.noPartners", "No training partners yet.")}</p>
                        <p className="text-xs mt-1">{t("zones.noPartnersHint", "Visit user profiles to add training partners.")}</p>
                      </div>
                    ) : (
                      <ScrollArea className="h-[360px]">
                        <div className="space-y-3">
                          {acceptedPartners.map((p) => (
                            <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={p.partner.image ?? ""} />
                                <AvatarFallback className="bg-primary/10 text-primary">{p.partner.name?.charAt(0) ?? "?"}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{p.partner.name ?? "Partner"}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <Badge variant="outline" className="text-xs">{t("zones.lvl")} {p.partner.level}</Badge>
                                  <span className="text-xs text-muted-foreground">{rankName(p.partner.rank, "Bronze")}</span>
                                </div>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleInvitePartner(p.partner.id, p.partner.name)}
                                  disabled={invitePartner.isPending}
                                >
                                  {invitePartner.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <><UserPlus className="w-3 h-3 mr-1" />{t("zones.inviteBtn")}</>}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => setChatPartnership(p)}
                                >
                                  <MessageCircle className="w-3 h-3 mr-1" />{t("zones.chatBtn")}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>

          {/* Activity Feed */}
          <Card className="bg-card border-border overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                {t("zones.activityFeed", "Recent Activity")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/50">
                {mockActivities.map((act) => (
                  <div key={act.id} className="p-4 flex items-start gap-3 hover:bg-secondary/10 transition-colors group">
                    <div className={`mt-1 p-2 rounded-full ${
                      act.type === "workout" ? "bg-primary/10 text-primary" : 
                      act.type === "level" ? "bg-accent/10 text-accent" : "bg-muted text-muted-foreground"
                    }`}>
                      {act.type === "workout" ? <Dumbbell className="w-3.5 h-3.5" /> : 
                       act.type === "level" ? <Trophy className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">
                        <span className="font-bold text-foreground">{act.user}</span>{" "}
                        <span className="text-muted-foreground">{act.action}</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground/60 mt-0.5">{act.time}</p>
                    </div>
                    <ArrowLeft className="w-3 h-3 rotate-180 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground" />
                  </div>
                ))}
              </div>
              <Button variant="ghost" className="w-full text-xs text-muted-foreground h-9 rounded-none border-t border-border/50">
                {t("zones.viewAllActivity", "View All Activity")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ZoneDetail;
