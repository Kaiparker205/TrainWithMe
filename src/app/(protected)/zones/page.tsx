"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dumbbell,
  Users,
  Swords,
  Mountain,
  ArrowRight,
  Plus,
  Loader2,
  MapPin,
  Navigation2,
  Sparkles,
} from "lucide-react";
import { AIZoneIntelligence } from "@/components/zones/AIZoneIntelligence";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import dynamic from "next/dynamic";

const LocationPickerMap = dynamic(
  () => import("@/components/map/LocationPickerMap").then((m) => m.LocationPickerMap),
  { ssr: false }
);

const TrainingMap = dynamic(() => import("@/components/map/TrainingMap"), { ssr: false });

// ─── Types ────────────────────────────────────────────────────────────────────

type SportCategory = "fitness" | "team_sports" | "combat_sports" | "outdoor_sports";

interface Zone {
  id: string;
  name: string;
  description: string | null;
  category: SportCategory;
  iconUrl: string | null;
  member_count: number | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const categoryIcons: Record<SportCategory, React.ElementType> = {
  fitness: Dumbbell,
  team_sports: Users,
  combat_sports: Swords,
  outdoor_sports: Mountain,
};


const emojiIcons = ["💪", "⚽", "🥊", "🏔️", "🎾", "🏊", "🧘", "🚴", "🏀", "🏃"];

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { 
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useSportZones(category?: SportCategory) {
  const params = category ? `?category=${category}` : "";
  return useQuery<Zone[]>({
    queryKey: ["sport-zones", category],
    queryFn: () => apiFetch<Zone[]>(`/api/zones${params}`),
  });
}

function useSportCodes() {
  return useQuery<{ id: number; englishDescription: string; arabicDescription: string; frenchDescription: string; type: string }[]>({
    queryKey: ["sport-codes"],
    queryFn: () => apiFetch(`/api/codes?parentType=SPORT&exploitable=true`),
  });
}

function useMyZones() {
  return useQuery<Zone[]>({
    queryKey: ["my-zones"],
    queryFn: () => apiFetch<Zone[]>("/api/zones/my"),
  });
}

function useAllZones() {
  return useQuery<Zone[]>({
    queryKey: ["sport-zones-all"],
    queryFn: () => apiFetch<Zone[]>("/api/zones"),
  });
}

// Haversine distance in km between two lat/lng points
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const SportZones = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { options: categories } = useCodeOptions("SPORT_CATEGORY");
  
  const [activeCategory, setActiveCategory] = useState<SportCategory | "near_you">("fitness");
  const [selectedCode, setSelectedCode] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  // Create Form State
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "fitness" as SportCategory,
    icon: "💪",
    latitude: null as number | null,
    longitude: null as number | null,
    address: "",
  });

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false)
    );
  }, []);

  const getCodeLabel = (code: { englishDescription: string; arabicDescription: string; frenchDescription: string }) => {
    if (i18n.language === "ar") return code.arabicDescription;
    if (i18n.language === "fr") return code.frenchDescription;
    return code.englishDescription;
  };

  const categoryForQuery = activeCategory === "near_you" ? undefined : activeCategory;
  const { data: rawZones, isLoading } = useSportZones(categoryForQuery);

  const zones = rawZones?.filter((zone) => {
    if (selectedCode === "all") return true;
    const code = codes?.find((c) => c.type === selectedCode);
    if (!code) return true;
    const label = getCodeLabel(code).toLowerCase();
    return zone.name.toLowerCase().includes(label) || zone.description?.toLowerCase().includes(label);
  });
  const { data: codes, isLoading: loadingCodes } = useSportCodes();
  const { data: myZones } = useMyZones();
  const { data: allZones } = useAllZones();

  // Zones with coordinates for the mini-map
  const myZonesOnMap = (myZones ?? []).filter((z) => z.latitude != null && z.longitude != null);

  // Nearby zones: zones with coords, sorted by distance, within 50 km, not already in myZones
  const myZoneIds = new Set((myZones ?? []).map((z) => z.id));
  const nearbyZones = userLocation
    ? (allZones ?? [])
        .filter((z) => z.latitude != null && z.longitude != null && !myZoneIds.has(z.id))
        .map((z) => ({ ...z, distKm: distanceKm(userLocation.lat, userLocation.lng, z.latitude!, z.longitude!) }))
        .filter((z) => z.distKm <= 50)
        .sort((a, b) => a.distKm - b.distKm)
        .slice(0, 10)
    : [];

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => 
      apiFetch("/api/zones", {
        method: "POST",
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sport-zones"] });
      queryClient.invalidateQueries({ queryKey: ["my-zones"] });
      toast.success(t("zones.createSuccess"));
      setIsCreateDialogOpen(false);
      setFormData({ name: "", description: "", category: "fitness", icon: "💪", latitude: null, longitude: null, address: "" });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    createMutation.mutate(formData);
  };
  
  return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("zones.title")}</h1>
            <p className="text-muted-foreground mt-1">
              {t("zones.subtitle")}
            </p>
          </div>
          
          <AIZoneIntelligence userExperience={{ years: 5 }} />

          <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
            {/* Create Zone Dialog */}
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto shadow-premium hover:shadow-premium-hover transition-all">
                  <Plus className="w-4 h-4 mr-2" />
                  {t("zones.createButton")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[480px] bg-card border-border shadow-2xl max-h-[90vh] overflow-y-auto">
                <form onSubmit={handleCreate}>
                  <DialogHeader>
                    <DialogTitle>{t("zones.createDialogTitle")}</DialogTitle>
                    <DialogDescription>
                      {t("zones.createDialogDesc")}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name">{t("zones.formName")}</Label>
                      <Input
                        id="name"
                        placeholder="e.g. Downtown Football Club"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="description">{t("zones.formDescription")}</Label>
                      <Textarea
                        id="description"
                        placeholder="What is this zone about?"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="category">{t("zones.formCategory")}</Label>
                      <Select 
                        value={formData.category} 
                        onValueChange={(v) => setFormData({ ...formData, category: v as SportCategory })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(cat => (
                            <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>{t("zones.formIcon")}</Label>
                      <div className="flex flex-wrap gap-2">
                        {emojiIcons.map(emoji => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setFormData({ ...formData, icon: emoji })}
                            className={`w-10 h-10 flex items-center justify-center rounded-md border transition-all ${
                              formData.icon === emoji
                                ? "bg-primary border-primary text-white scale-110"
                                : "bg-secondary border-border hover:border-primary/50"
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Location Picker */}
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {t("zones.formLocation")}
                        <span className="text-muted-foreground text-xs font-normal ml-1">{t("zones.formLocationOptional")}</span>
                      </Label>
                      <LocationPickerMap
                        value={
                          formData.latitude != null && formData.longitude != null
                            ? { lat: formData.latitude, lng: formData.longitude, address: formData.address }
                            : null
                        }
                        onChange={(loc) =>
                          setFormData({ ...formData, latitude: loc.lat, longitude: loc.lng, address: loc.address })
                        }
                        height="200px"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button 
                      type="submit" 
                      disabled={createMutation.isPending}
                      className="w-full sm:w-auto"
                    >
                      {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      {t("zones.createSubmit")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Dropdown for Sports Code */}
            <div className="w-full sm:w-64">
              <Select value={selectedCode} onValueChange={setSelectedCode}>
                <SelectTrigger>
                  <SelectValue placeholder={loadingCodes ? t("zones.loadingSports") : t("zones.selectSport")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("zones.allSports")}</SelectItem>
                  {codes?.map((code) => (
                    <SelectItem key={code.id} value={code.type}>
                      {getCodeLabel(code)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* My Zones — map + suggestion cards */}
        {myZones && myZones.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-heading font-semibold flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                {t("zones.myZones")}
              </h2>
              <span className="text-sm text-muted-foreground">{t("zones.myZonesCount", { count: myZones.length })}</span>
            </div>

            {/* Mini map — only if any zone has coordinates */}
            {myZonesOnMap.length > 0 && (
              <Card className="bg-card border-border overflow-hidden">
                <div className="h-[260px]">
                  <TrainingMap
                    zones={myZonesOnMap}
                    userLocation={null}
                  />
                </div>
              </Card>
            )}

            {/* Horizontal scroll cards */}
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory">
              {myZones.map((zone) => {
                const CategoryIcon = categoryIcons[zone.category as SportCategory] ?? Dumbbell;
                return (
                  <Card
                    key={zone.id}
                    className="bg-card border-border card-hover group cursor-pointer shrink-0 w-64 snap-start"
                    onClick={() => router.push(`/zones/${zone.id}`)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-heading text-base truncate">{zone.name}</CardTitle>
                        <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center text-lg shrink-0">
                          {zone.iconUrl || <CategoryIcon className="w-4 h-4 text-primary" />}
                        </div>
                      </div>
                      {zone.category && (
                        <Badge variant="outline" className="text-xs w-fit capitalize">{zone.category.replace("_", " ")}</Badge>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {zone.address && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="line-clamp-1">{zone.address}</span>
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {t("zones.memberCount", { count: zone.member_count ?? 0 })}
                        </span>
                        <Button variant="ghost" size="sm" className="h-7 px-2 group-hover:text-primary">
                          {t("zones.enter")}
                          <ArrowRight className="w-3 h-3 ml-1" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        <Tabs
          value={activeCategory}
          onValueChange={(v) => setActiveCategory(v as SportCategory | "near_you")}
        >
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-5 bg-secondary">
            {categories.map((cat) => {
              const Icon = categoryIcons[cat.value];
              return (
                <TabsTrigger
                  key={cat.value}
                  value={cat.value}
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Icon className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">{t(`zones.category.${cat.value}`)}</span>
                </TabsTrigger>
              );
            })}
            <TabsTrigger
              value="near_you"
              className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
            >
              <Navigation2 className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">{t("zones.nearYouTab")}</span>
              {locating && <Loader2 className="w-3 h-3 ml-1 animate-spin" />}
              {!locating && nearbyZones.length > 0 && (
                <span className="ml-1 text-xs bg-emerald-500/20 text-emerald-600 px-1.5 rounded-full">
                  {nearbyZones.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {categories.map((cat) => (
            <TabsContent key={cat.value} value={cat.value} className="mt-6">
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="bg-card border-border animate-pulse">
                      <CardHeader>
                        <div className="h-6 bg-muted rounded w-3/4" />
                      </CardHeader>
                      <CardContent>
                        <div className="h-4 bg-muted rounded w-full mb-2" />
                        <div className="h-4 bg-muted rounded w-2/3" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : zones?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                    <Dumbbell className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{t("zones.noZonesFound")}</h3>
                  <p className="text-muted-foreground mb-6 max-w-md">
                    {t("zones.noZonesDesc")}
                  </p>
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    {t("zones.createFirstZone")}
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {zones?.map((zone) => {
                    const CategoryIcon = categoryIcons[zone.category] ?? Dumbbell;
                    return (
                      <Card
                        key={zone.id}
                        className="bg-card border-border card-hover group cursor-pointer"
                        onClick={() => router.push(`/zones/${zone.id}`)}
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle className="font-heading text-lg">{zone.name}</CardTitle>
                            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-xl">
                              {zone.iconUrl || <CategoryIcon className="w-5 h-5 text-primary" />}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <p className="text-muted-foreground text-sm line-clamp-2">{zone.description || t("zones.noDescription")}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">
                              {t("zones.memberCount", { count: zone.member_count ?? 0 })}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="group-hover:text-primary"
                            >
                              {t("zones.view")}
                              <ArrowRight className="w-4 h-4 ml-1" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          ))}

          {/* ── Near You tab ── */}
          <TabsContent value="near_you" className="mt-6 space-y-6">
            {locating ? (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                <p className="text-muted-foreground">{t("zones.detectingLocation")}</p>
              </div>
            ) : !userLocation ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                  <Navigation2 className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{t("zones.locationRequired")}</h3>
                <p className="text-muted-foreground max-w-md">
                  {t("zones.locationRequiredDesc")}
                </p>
              </div>
            ) : nearbyZones.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                  <MapPin className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{t("zones.noNearbyZones")}</h3>
                <p className="text-muted-foreground mb-6 max-w-md">
                  {t("zones.noNearbyZonesDesc")}
                </p>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  {t("zones.createFirstZone")}
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    {t("zones.nearYouFound", { count: nearbyZones.length })}
                  </p>
                </div>

                {/* Full map */}
                <Card className="bg-card border-border overflow-hidden">
                  <div className="h-[340px]">
                    <TrainingMap zones={nearbyZones} userLocation={userLocation} />
                  </div>
                </Card>

                {/* Grid of zone cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {nearbyZones.map((zone) => {
                    const CategoryIcon = categoryIcons[zone.category as SportCategory] ?? Dumbbell;
                    return (
                      <Card
                        key={zone.id}
                        className="bg-card border-border card-hover group cursor-pointer"
                        onClick={() => router.push(`/zones/${zone.id}`)}
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="font-heading text-base truncate">{zone.name}</CardTitle>
                            <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center text-lg shrink-0">
                              {zone.iconUrl || <CategoryIcon className="w-4 h-4 text-primary" />}
                            </div>
                          </div>
                          {zone.category && (
                            <Badge variant="outline" className="text-xs w-fit capitalize">{zone.category.replace("_", " ")}</Badge>
                          )}
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {zone.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">{zone.description}</p>
                          )}
                          {zone.address && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="line-clamp-1">{zone.address}</span>
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-xs font-semibold text-emerald-500 flex items-center gap-1">
                              <Navigation2 className="w-3 h-3" />
                              {zone.distKm < 1
                                ? t("zones.distanceM", { m: Math.round(zone.distKm * 1000) })
                                : t("zones.distanceKm", { km: zone.distKm.toFixed(1) })}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {t("zones.memberCount", { count: zone.member_count ?? 0 })}
                              </span>
                              <Button variant="ghost" size="sm" className="h-7 px-2 group-hover:text-primary">
                                {t("zones.join")}
                                <ArrowRight className="w-3 h-3 ml-1" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
  );
};

export default SportZones;
