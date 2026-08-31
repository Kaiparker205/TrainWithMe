"use client";

import { useState, useEffect, useRef } from "react";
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
  HelpCircle,
  Trash2,
  Archive,
  Eye,
  Pencil,
  CalendarClock,
} from "lucide-react";
import { AIZoneIntelligence } from "@/components/zones/AIZoneIntelligence";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

const LocationPickerMap = dynamic(
  () => import("@/components/map/LocationPickerMap").then((m) => m.LocationPickerMap),
  { ssr: false }
);

const TrainingMap = dynamic(() => import("@/components/map/TrainingMap"), { ssr: false });

const GymSpace3D = dynamic(() => import("@/components/zones/GymSpace3D"), { ssr: false });
const OutdoorField3D = dynamic(() => import("@/components/zones/OutdoorField3D"), { ssr: false });
const BoxingRing3D = dynamic(() => import("@/components/zones/BoxingRing3D"), { ssr: false });
const SwimmingPool3D = dynamic(() => import("@/components/zones/SwimmingPool3D"), { ssr: false });
const ForestTrail3D = dynamic(() => import("@/components/zones/ForestTrail3D"), { ssr: false });
const Beach3D = dynamic(() => import("@/components/zones/Beach3D"), { ssr: false });
const RunningTrack3D = dynamic(() => import("@/components/zones/RunningTrack3D"), { ssr: false });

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
  startDate?: string | null;
  endDate?: string | null;
  creatorId?: string | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const categoryIcons: Record<SportCategory, React.ElementType> = {
  fitness: Dumbbell,
  team_sports: Users,
  combat_sports: Swords,
  outdoor_sports: Mountain,
};


const emojiIcons = ["💪", "⚽", "🥊", "🏔️", "🎾", "🏊", "🧘", "🚴", "🏀", "🏃"];

type TrainingArea = "gym" | "outdoor_field" | "boxing_ring" | "swimming_pool" | "forest" | "beach" | "running_track";

const trainingAreas: { value: TrainingArea; labelKey: string; label: string; emoji: string }[] = [
  { value: "gym", labelKey: "zones.areaGym", label: "Gym", emoji: "🏋️" },
  { value: "outdoor_field", labelKey: "zones.areaOutdoorField", label: "Outdoor Field", emoji: "⚽" },
  { value: "boxing_ring", labelKey: "zones.areaBoxingRing", label: "Boxing Ring", emoji: "🥊" },
  { value: "swimming_pool", labelKey: "zones.areaSwimmingPool", label: "Swimming Pool", emoji: "🏊" },
  { value: "forest", labelKey: "zones.areaForest", label: "Forest", emoji: "🌲" },
  { value: "beach", labelKey: "zones.areaBeach", label: "Beach", emoji: "🏖️" },
  { value: "running_track", labelKey: "zones.areaRunningTrack", label: "Running Track", emoji: "🏃" },
];

const categoryDefaultArea: Record<SportCategory, TrainingArea> = {
  fitness: "gym",
  team_sports: "outdoor_field",
  combat_sports: "boxing_ring",
  outdoor_sports: "outdoor_field",
};

const renderTrainingArea = (area: TrainingArea) => {
  switch (area) {
    case "outdoor_field": return <OutdoorField3D />;
    case "boxing_ring": return <BoxingRing3D />;
    case "swimming_pool": return <SwimmingPool3D />;
    case "forest": return <ForestTrail3D />;
    case "beach": return <Beach3D />;
    case "running_track": return <RunningTrack3D />;
    default: return <GymSpace3D />;
  }
};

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
    refetchInterval: 15000,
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
    refetchInterval: 15000,
  });
}

function useAllZones() {
  return useQuery<Zone[]>({
    queryKey: ["sport-zones-all"],
    queryFn: () => apiFetch<Zone[]>("/api/zones"),
    refetchInterval: 15000,
  });
}

function useProfile() {
  return useQuery<{ userId: string }>({
    queryKey: ["profile"],
    queryFn: () => apiFetch("/api/profile"),
  });
}

function useDeleteZone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (zoneId: string) =>
      apiFetch(`/api/zones/${zoneId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sport-zones"] });
      queryClient.invalidateQueries({ queryKey: ["my-zones"] });
      queryClient.invalidateQueries({ queryKey: ["sport-zones-all"] });
      toast.success("Zone deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

function useUpdateZoneDates() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ zoneId, startDate, endDate }: { zoneId: string; startDate: string; endDate: string }) =>
      apiFetch(`/api/zones/${zoneId}`, {
        method: "PATCH",
        body: JSON.stringify({ startDate, endDate }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sport-zones"] });
      queryClient.invalidateQueries({ queryKey: ["my-zones"] });
      queryClient.invalidateQueries({ queryKey: ["sport-zones-all"] });
      toast.success("Zone dates updated successfully");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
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

// Check if zone is active based on end date
function isZoneActive(endDate: string | null | undefined): boolean {
  if (!endDate) return true;
  const now = new Date();
  const end = new Date(endDate);
  return now <= end;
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
  const [showArchived, setShowArchived] = useState(false);
  const [editDatesZone, setEditDatesZone] = useState<Zone | null>(null);
  const [editDates, setEditDates] = useState({ startDate: "", endDate: "" });
  const driverRef = useRef<any>(null);
  const hasSeenTour = useRef(false);

  const startTour = () => {
    if (driverRef.current) {
      driverRef.current.drive();
    } else {
      const driverObj = driver({
        showProgress: true,
        steps: [
          {
            element: '#create-zone-btn',
            popover: {
              title: t('zones.tour.createTitle', 'Create Zone'),
              description: t('zones.tour.createDesc', 'Create a new training zone with location and dates.'),
            },
          },
          {
            element: '#my-zones-section',
            popover: {
              title: t('zones.tour.myZonesTitle', 'My Zones'),
              description: t('zones.tour.myZonesDesc', 'View and manage your training zones.'),
            },
          },
          {
            element: '#zone-categories',
            popover: {
              title: t('zones.tour.categoriesTitle', 'Zone Categories'),
              description: t('zones.tour.categoriesDesc', 'Browse zones by category: fitness, team sports, combat sports, and outdoor sports.'),
            },
          },
          {
            element: '#near-you-tab',
            popover: {
              title: t('zones.tour.nearYouTitle', 'Near You'),
              description: t('zones.tour.nearYouDesc', 'Find training zones near your current location.'),
            },
          },
        ],
        onCloseClick: () => {
          localStorage.setItem('drivejs_zones_tour_seen', 'true');
        },
        onDestroyed: () => {
          localStorage.setItem('drivejs_zones_tour_seen', 'true');
        },
      });

      driverRef.current = driverObj;
      driverObj.drive();
    }
  };

  useEffect(() => {
    const tourEnabled = localStorage.getItem('drivejs_zones_tour_enabled') !== 'false';
    const hasSeenZonesTour = localStorage.getItem('drivejs_zones_tour_seen');

    if (tourEnabled && !hasSeenZonesTour && !hasSeenTour.current) {
      hasSeenTour.current = true;
      startTour();
    }
  }, [t]);

  // Create Form State
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "fitness" as SportCategory,
    icon: "💪",
    latitude: null as number | null,
    longitude: null as number | null,
    address: "",
    startDate: "",
    endDate: "",
    trainingArea: "gym" as TrainingArea,
  });
  const [previewAreaOpen, setPreviewAreaOpen] = useState(false);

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
  const { data: codes, isLoading: loadingCodes } = useSportCodes();
  const { data: myZones } = useMyZones();
  const { data: allZones } = useAllZones();
  const { data: profile } = useProfile();
  const deleteMutation = useDeleteZone();
  const updateDatesMutation = useUpdateZoneDates();

  const openEditDates = (zone: Zone) => {
    setEditDatesZone(zone);
    setEditDates({
      startDate: zone.startDate ? zone.startDate.slice(0, 10) : "",
      endDate: zone.endDate ? zone.endDate.slice(0, 10) : "",
    });
  };

  const handleUpdateDates = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDatesZone) return;
    if (!editDates.startDate || !editDates.endDate) {
      toast.error(t("zones.datesRequired"));
      return;
    }
    updateDatesMutation.mutate(
      { zoneId: editDatesZone.id, startDate: editDates.startDate, endDate: editDates.endDate },
      { onSuccess: () => setEditDatesZone(null) }
    );
  };

  const zones = rawZones?.filter((zone) => {
    if (selectedCode === "all") return true;
    const code = codes?.find((c) => c.type === selectedCode);
    if (!code) return true;
    const label = getCodeLabel(code).toLowerCase();
    return zone.name.toLowerCase().includes(label) || zone.description?.toLowerCase().includes(label);
  }).filter((zone) => {
    if (!showArchived) return isZoneActive(zone.endDate);
    return true;
  });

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
      setFormData({ name: "", description: "", category: "fitness", icon: "💪", latitude: null, longitude: null, address: "", startDate: "", endDate: "", trainingArea: "gym" });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    if (!formData.latitude || !formData.longitude) {
      toast.error(t("zones.locationRequired"));
      return;
    }
    if (!formData.startDate || !formData.endDate) {
      toast.error(t("zones.datesRequired"));
      return;
    }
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
            <Button
              variant="outline"
              size="sm"
              onClick={startTour}
              className="self-start"
            >
              <HelpCircle className="w-4 h-4 mr-2" />
              {t('zones.startTour', 'Start Tour')}
            </Button>
            {/* Create Zone Dialog */}
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto shadow-premium hover:shadow-premium-hover transition-all" id="create-zone-btn">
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
                        onValueChange={(v) => setFormData({ ...formData, category: v as SportCategory, trainingArea: categoryDefaultArea[v as SportCategory] ?? "gym" })}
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

                    {/* Training Area Picker */}
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between">
                        <Label>{t("zones.formTrainingArea", "Training Area")}</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setPreviewAreaOpen(true)}
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          {t("zones.previewArea", "Preview")}
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {trainingAreas.map((area) => (
                          <button
                            key={area.value}
                            type="button"
                            onClick={() => setFormData({ ...formData, trainingArea: area.value })}
                            className={`flex items-center gap-2 p-2.5 rounded-md border text-left transition-all ${
                              formData.trainingArea === area.value
                                ? "border-primary bg-primary/10"
                                : "border-border bg-secondary hover:border-primary/50"
                            }`}
                          >
                            <span className="text-xl leading-none">{area.emoji}</span>
                            <span className="text-sm font-medium">{t(area.labelKey, area.label)}</span>
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t("zones.trainingAreaHint", "The 3D space members train in when they enter the zone.")}
                      </p>
                    </div>

                    {/* Location Picker */}
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {t("zones.formLocation")}
                        <span className="text-destructive text-xs font-normal ml-1">*</span>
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

                    {/* Start Date */}
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        {t("zones.formStartDate")}
                        <span className="text-destructive text-xs font-normal ml-1">*</span>
                      </Label>
                      <Input
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        required
                      />
                    </div>

                    {/* End Date */}
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        {t("zones.formEndDate")}
                        <span className="text-destructive text-xs font-normal ml-1">*</span>
                      </Label>
                      <Input
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        required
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

            {/* Training Area 3D Preview */}
            <Dialog open={previewAreaOpen} onOpenChange={setPreviewAreaOpen}>
              <DialogContent className="max-w-4xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <span className="text-xl leading-none">
                      {trainingAreas.find((a) => a.value === formData.trainingArea)?.emoji}
                    </span>
                    {t(
                      trainingAreas.find((a) => a.value === formData.trainingArea)?.labelKey ?? "zones.formTrainingArea",
                      trainingAreas.find((a) => a.value === formData.trainingArea)?.label ?? "Training Area"
                    )}
                  </DialogTitle>
                  <DialogDescription>
                    {t("zones.previewAreaDesc", "This is the 3D space members will train in. Use WASD / arrow keys to move around.")}
                  </DialogDescription>
                </DialogHeader>
                <div className="h-[60vh] rounded-lg overflow-hidden">
                  {previewAreaOpen && renderTrainingArea(formData.trainingArea)}
                </div>
              </DialogContent>
            </Dialog>

            {/* Edit Zone Dates Dialog */}
            <Dialog open={!!editDatesZone} onOpenChange={(open) => !open && setEditDatesZone(null)}>
              <DialogContent className="sm:max-w-[420px] bg-card border-border shadow-2xl">
                <form onSubmit={handleUpdateDates}>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <CalendarClock className="w-4 h-4" />
                      {t("zones.editDatesTitle", "Modify Zone Dates")}
                    </DialogTitle>
                    <DialogDescription>
                      {t("zones.editDatesDesc", "Update the start and end date for this zone.")}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        {t("zones.formStartDate")}
                        <span className="text-destructive text-xs font-normal ml-1">*</span>
                      </Label>
                      <Input
                        type="date"
                        value={editDates.startDate}
                        onChange={(e) => setEditDates({ ...editDates, startDate: e.target.value })}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        {t("zones.formEndDate")}
                        <span className="text-destructive text-xs font-normal ml-1">*</span>
                      </Label>
                      <Input
                        type="date"
                        value={editDates.endDate}
                        onChange={(e) => setEditDates({ ...editDates, endDate: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type="submit"
                      disabled={updateDatesMutation.isPending}
                      className="w-full sm:w-auto"
                    >
                      {updateDatesMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      {t("zones.editDatesSubmit", "Save Dates")}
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

            {/* Archive Toggle */}
            <Button
              variant={showArchived ? "default" : "outline"}
              size="sm"
              onClick={() => setShowArchived(!showArchived)}
              className="self-start"
            >
              <Archive className="w-4 h-4 mr-2" />
              {showArchived ? t("zones.hideArchived", "Hide Archived") : t("zones.showArchived", "Show Archived")}
            </Button>
          </div>
        </div>

        {/* My Zones — map + suggestion cards */}
        {myZones && myZones.length > 0 && (
          <div className="space-y-4" id="my-zones-section">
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
                    onZoneClick={(zone) => router.push(`/zones/${zone.id}`)}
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
                    className="bg-card border-border card-hover group shrink-0 w-64 snap-start"
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="font-heading text-base truncate cursor-pointer" onClick={() => router.push(`/zones/${zone.id}`)}>{zone.name}</CardTitle>
                        <div className="flex items-center gap-2">
                          {zone.creatorId != null && zone.creatorId === profile?.userId && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditDates(zone);
                                }}
                              >
                                <Pencil className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm(t("zones.deleteConfirm", "Are you sure you want to delete this zone?"))) {
                                    deleteMutation.mutate(zone.id);
                                  }
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </>
                          )}
                          <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center text-lg shrink-0">
                            {zone.iconUrl || <CategoryIcon className="w-4 h-4 text-primary" />}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        {zone.category && (
                          <Badge variant="outline" className="text-xs w-fit capitalize">{zone.category.replace("_", " ")}</Badge>
                        )}
                        <Badge variant={isZoneActive(zone.endDate) ? "default" : "secondary"} className="text-xs">
                          {isZoneActive(zone.endDate) ? t("zones.active", "Active") : t("zones.ended", "Ended")}
                        </Badge>
                      </div>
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
                        <Button variant="ghost" size="sm" className="h-7 px-2 group-hover:text-primary" onClick={() => router.push(`/zones/${zone.id}`)}>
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
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-5 bg-secondary" id="zone-categories">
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
              id="near-you-tab"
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
                        className="bg-card border-border card-hover group"
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle className="font-heading text-lg cursor-pointer" onClick={() => router.push(`/zones/${zone.id}`)}>{zone.name}</CardTitle>
                            <div className="flex items-center gap-2">
                              {zone.creatorId != null && zone.creatorId === profile?.userId && (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditDates(zone);
                                    }}
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm(t("zones.deleteConfirm", "Are you sure you want to delete this zone?"))) {
                                        deleteMutation.mutate(zone.id);
                                      }
                                    }}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </>
                              )}
                              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-xl">
                                {zone.iconUrl || <CategoryIcon className="w-5 h-5 text-primary" />}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            {zone.category && (
                              <Badge variant="outline" className="text-xs w-fit capitalize">{zone.category.replace("_", " ")}</Badge>
                            )}
                            <Badge variant={isZoneActive(zone.endDate) ? "default" : "secondary"} className="text-xs">
                              {isZoneActive(zone.endDate) ? t("zones.active", "Active") : t("zones.ended", "Ended")}
                            </Badge>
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
                              onClick={() => router.push(`/zones/${zone.id}`)}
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
                    <TrainingMap zones={nearbyZones} userLocation={userLocation} onZoneClick={(zone) => router.push(`/zones/${zone.id}`)} />
                  </div>
                </Card>

                {/* Grid of zone cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {nearbyZones.map((zone) => {
                    const CategoryIcon = categoryIcons[zone.category as SportCategory] ?? Dumbbell;
                    return (
                      <Card
                        key={zone.id}
                        className="bg-card border-border card-hover group"
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="font-heading text-base truncate cursor-pointer" onClick={() => router.push(`/zones/${zone.id}`)}>{zone.name}</CardTitle>
                            <div className="flex items-center gap-2">
                              {zone.creatorId != null && zone.creatorId === profile?.userId && (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditDates(zone);
                                    }}
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm(t("zones.deleteConfirm", "Are you sure you want to delete this zone?"))) {
                                        deleteMutation.mutate(zone.id);
                                      }
                                    }}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </>
                              )}
                              <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center text-lg shrink-0">
                                {zone.iconUrl || <CategoryIcon className="w-4 h-4 text-primary" />}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            {zone.category && (
                              <Badge variant="outline" className="text-xs w-fit capitalize">{zone.category.replace("_", " ")}</Badge>
                            )}
                            <Badge variant={isZoneActive(zone.endDate) ? "default" : "secondary"} className="text-xs">
                              {isZoneActive(zone.endDate) ? t("zones.active", "Active") : t("zones.ended", "Ended")}
                            </Badge>
                          </div>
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
                              <Button variant="ghost" size="sm" className="h-7 px-2 group-hover:text-primary" onClick={() => router.push(`/zones/${zone.id}`)}>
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
