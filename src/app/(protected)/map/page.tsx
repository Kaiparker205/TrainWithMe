"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MapPin, Dumbbell, Users, GraduationCap, Star, Plus, Navigation, Loader2, Calendar, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import { AIMapIntelligence } from "@/components/map/AIMapIntelligence";

const TrainingMap = dynamic(() => import("@/components/map/TrainingMap"), { ssr: false });

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrainingLocation {
  id: string; name: string; description: string | null;
  category: string; latitude: number; longitude: number;
  address: string | null; rating: number;
}

interface NearbyCoach {
  id: string; name: string | null; location_address: string | null;
  latitude: number | null; longitude: number | null;
}

interface SportZone {
  id: string; name: string; description: string | null;
  category: string | null; latitude: number | null; longitude: number | null;
  address: string | null; member_count: number | null;
}

interface GuildEvent {
  id: string; title: string; description: string | null;
  location: string | null; latitude: number | null; longitude: number | null;
  startTime: string; endTime: string | null;
  guild: { id: string; name: string } | null;
  _count?: { participants: number };
}

interface NewLocation {
  name: string; description: string; category: string;
  latitude: number; longitude: number; address: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────


// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useTrainingLocations(category?: string) {
  const params = category ? `?category=${category}` : "";
  return useQuery<TrainingLocation[]>({
    queryKey: ["locations", category],
    queryFn: () => apiFetch(`/api/locations${params}`),
  });
}

function useNearbyCoaches() {
  return useQuery<NearbyCoach[]>({
    queryKey: ["coaches-nearby"],
    queryFn: () => apiFetch("/api/locations/coaches/nearby"),
  });
}

function useAllZones() {
  return useQuery<SportZone[]>({
    queryKey: ["map-zones"],
    queryFn: () => apiFetch("/api/zones"),
  });
}

function useAllEvents() {
  return useQuery<GuildEvent[]>({
    queryKey: ["map-events"],
    queryFn: () => apiFetch("/api/guilds/events"),
  });
}

function useAddLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: NewLocation) =>
      apiFetch("/api/locations", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["locations"] }),
  });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const Map = () => {
  const { t } = useTranslation();
  const { options: locationCategories } = useCodeOptions("TRAINING_LOCATION");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [newLocation, setNewLocation] = useState<NewLocation>({
    name: "", description: "", category: "gym", latitude: 0, longitude: 0, address: "",
  });

  const { data: locations, isLoading } = useTrainingLocations(selectedCategory || undefined);
  const { data: coaches } = useNearbyCoaches();
  const { data: zones } = useAllZones();
  const { data: events } = useAllEvents();
  const addLocation = useAddLocation();
  const { toast } = useToast();

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserLocation({ lat: 34.05, lng: -6.45 }) // fallback: Maamora forest, Morocco
    );
  }, []);

  const handleAddLocation = () => {
    if (!newLocation.name || !newLocation.latitude || !newLocation.longitude) {
      toast({ title: t("map.missingInfoTitle", "Missing information"), description: t("map.missingInfoDesc", "Please fill in all required fields"), variant: "destructive" });
      return;
    }
    addLocation.mutate(newLocation, {
      onSuccess: () => {
        setAddDialogOpen(false);
        setNewLocation({ name: "", description: "", category: "gym", latitude: 0, longitude: 0, address: "" });
        toast({ title: t("map.locationAddedTitle", "Location added!"), description: t("map.locationAddedDesc", "Thanks for contributing to the community") });
      },
    });
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setNewLocation((prev) => ({ ...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
      toast({ title: t("map.locationDetectedTitle", "Location detected"), description: t("map.locationDetectedDesc", "Your current location has been set") });
    });
  };

  // Map-ready data
  const mapCoaches = (coaches ?? []).map((c) => ({
    id: c.id,
    full_name: c.name ?? "Coach",
    location_lat: c.latitude,
    location_lng: c.longitude,
    location_address: c.location_address,
    specialties: null,
  }));

  const upcomingEvents = (events ?? []).filter((e) => new Date(e.startTime) >= new Date());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
            <MapPin className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("map.title", "Training Map")}</h1>
            <p className="text-muted-foreground">{t("map.subtitle", "Find gyms, parks, courts, zones and events near you")}</p>
          </div>
        </div>

        <AIMapIntelligence mapEntries={{ locationCount: locations?.length }} />

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />{t("map.addLocation", "Add Location")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t("map.addTrainingLocation", "Add Training Location")}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("map.nameLabel", "Name *")}</label>
                <Input value={newLocation.name} onChange={(e) => setNewLocation((p) => ({ ...p, name: e.target.value }))} placeholder={t("map.namePlaceholder", "e.g., Central Park Running Track")} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("map.categoryLabel", "Category")}</label>
                <Select value={newLocation.category} onValueChange={(v) => setNewLocation((p) => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{locationCategories.map((c) => <SelectItem key={c.value} value={c.value}>{t(`map.category.${c.value}`, c.label)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("map.descriptionLabel", "Description")}</label>
                <Textarea value={newLocation.description} onChange={(e) => setNewLocation((p) => ({ ...p, description: e.target.value }))} placeholder={t("map.descriptionPlaceholder", "Describe the location...")} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("map.addressLabel", "Address")}</label>
                <Input value={newLocation.address} onChange={(e) => setNewLocation((p) => ({ ...p, address: e.target.value }))} placeholder={t("map.addressPlaceholder", "Full address")} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("map.latitudeLabel", "Latitude *")}</label>
                  <Input type="number" step="any" value={newLocation.latitude || ""} onChange={(e) => setNewLocation((p) => ({ ...p, latitude: parseFloat(e.target.value) || 0 }))} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("map.longitudeLabel", "Longitude *")}</label>
                  <Input type="number" step="any" value={newLocation.longitude || ""} onChange={(e) => setNewLocation((p) => ({ ...p, longitude: parseFloat(e.target.value) || 0 }))} />
                </div>
              </div>
              <Button variant="outline" onClick={getCurrentLocation} className="w-full">
                <Navigation className="w-4 h-4 mr-2" />{t("map.useCurrentLocation", "Use My Current Location")}
              </Button>
              <Button onClick={handleAddLocation} disabled={addLocation.isPending} className="w-full">
                {addLocation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{t("map.addLocation", "Add Location")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Map — shows locations, coaches, zones with coordinates, and events */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" />{t("map.legendLocations", "Locations")}</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-purple-500 inline-block" />{t("map.legendCoaches", "Coaches")}</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />{t("map.legendZones", "Zones")}</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" />{t("map.legendEvents", "Events")}</span>
          </div>
        </CardHeader>
        <div className="h-[420px]">
          <TrainingMap
            locations={locations ?? []}
            coaches={mapCoaches}
            zones={zones ?? []}
            events={upcomingEvents}
            userLocation={userLocation}
          />
        </div>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="locations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="locations"><Dumbbell className="w-4 h-4 mr-2" />{t("map.tabLocations", "Locations")}</TabsTrigger>
          <TabsTrigger value="coaches"><GraduationCap className="w-4 h-4 mr-2" />{t("map.tabCoaches", "Coaches")}</TabsTrigger>
          <TabsTrigger value="zones"><Globe className="w-4 h-4 mr-2" />{t("map.tabZones", "Zones")}</TabsTrigger>
          <TabsTrigger value="events"><Calendar className="w-4 h-4 mr-2" />{t("map.tabEvents", "Events")}</TabsTrigger>
          <TabsTrigger value="partners"><Users className="w-4 h-4 mr-2" />{t("map.tabPartners", "Partners")}</TabsTrigger>
        </TabsList>

        {/* Locations tab */}
        <TabsContent value="locations" className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button variant={!selectedCategory ? "default" : "outline"} size="sm" onClick={() => setSelectedCategory("")}>{t("map.filterAll", "All")}</Button>
            {locationCategories.map((cat) => (
              <Button key={cat.value} variant={selectedCategory === cat.value ? "default" : "outline"} size="sm" onClick={() => setSelectedCategory(cat.value)}>
                {t(`map.category.${cat.value}`, cat.label)}
              </Button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              <p className="col-span-full text-center py-8 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />{t("map.loading", "Loading...")}
              </p>
            ) : locations?.length === 0 ? (
              <Card className="col-span-full bg-card border-border">
                <CardContent className="py-8 text-center text-muted-foreground">
                  <MapPin className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>{t("map.noLocations", "No locations found. Be the first to add one!")}</p>
                </CardContent>
              </Card>
            ) : (
              locations?.map((loc) => (
                <Card key={loc.id} className="bg-card border-border card-hover">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                          <Dumbbell className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{loc.name}</CardTitle>
                          <span className="text-xs text-muted-foreground capitalize">{t(`map.category.${loc.category}`, loc.category)}</span>
                        </div>
                      </div>
                      {loc.rating > 0 && (
                        <div className="flex items-center gap-1 text-amber-500">
                          <Star className="w-4 h-4 fill-current" /><span className="text-sm">{loc.rating}</span>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {loc.description && <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{loc.description}</p>}
                    {loc.address && <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" />{loc.address}</p>}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Coaches tab */}
        <TabsContent value="coaches" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {!coaches || coaches.length === 0 ? (
              <Card className="col-span-full bg-card border-border">
                <CardContent className="py-8 text-center text-muted-foreground">
                  <GraduationCap className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>{t("map.noCoachesInfo", "No coaches with location info yet")}</p>
                </CardContent>
              </Card>
            ) : (
              coaches.map((coach) => (
                <Card key={coach.id} className="bg-card border-border card-hover">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                        <GraduationCap className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-medium">{coach.name}</h3>
                        {coach.location_address && <p className="text-sm text-muted-foreground">{coach.location_address}</p>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Zones tab */}
        <TabsContent value="zones" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {!zones || zones.length === 0 ? (
              <Card className="col-span-full bg-card border-border">
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Globe className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>{t("map.noZones", "No sport zones found.")}</p>
                </CardContent>
              </Card>
            ) : (
              zones.map((zone) => (
                <Card key={zone.id} className="bg-card border-border card-hover">
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center text-xl shrink-0">
                        🏟
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium truncate">{zone.name}</h3>
                        {zone.category && (
                          <Badge variant="outline" className="text-xs capitalize mt-1">
                            {zone.category.replace("_", " ")}
                          </Badge>
                        )}
                        {zone.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{zone.description}</p>
                        )}
                        {zone.address && (
                          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />{zone.address}
                          </p>
                        )}
                        {zone.member_count != null && (
                          <p className="text-xs text-muted-foreground mt-1">👥 {zone.member_count} {t("map.members", "members")}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Events tab */}
        <TabsContent value="events" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {!events || events.length === 0 ? (
              <Card className="col-span-full bg-card border-border">
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>{t("map.noEvents", "No upcoming events found.")}</p>
                </CardContent>
              </Card>
            ) : (
              events.map((event) => (
                <Card key={event.id} className="bg-card border-border card-hover">
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center shrink-0">
                        <Calendar className="w-5 h-5 text-red-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium truncate">{event.title}</h3>
                        {event.guild?.name && (
                          <p className="text-xs text-muted-foreground">{event.guild.name}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>🗓 {new Date(event.startTime).toLocaleDateString()} {new Date(event.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                      {event.location && <p>📍 {event.location}</p>}
                      {event._count?.participants != null && (
                        <p>👥 {event._count.participants} {t("map.participants", "participants")}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Partners tab */}
        <TabsContent value="partners">
          <Card className="bg-card border-border">
            <CardContent className="py-8 text-center text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="mb-4">{t("map.partnerMatchingComingSoon", "Find training partners near you.")}</p>
              <Button asChild variant="outline">
                <a href="/community">{t("map.goToCommunity", "Browse Community")}</a>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Map;
