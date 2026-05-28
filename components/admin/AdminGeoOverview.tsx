"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip as ChartTooltip,
  Legend as ChartLegend
} from "recharts";
import dynamic from "next/dynamic";
import { Map as MapIcon, Globe, PieChart as PieChartIcon, Loader2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Dynamically import map to avoid SSR issues with Leaflet
const TrainingMap = dynamic(() => import("@/components/map/TrainingMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-secondary/20 rounded-xl">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  ),
});

interface GeoData {
  mapData: {
    zones: any[];
    events: any[];
    locations: any[];
  };
  stats: {
    zoneCount: number;
    eventCount: number;
    locationCount: number;
    distribution: { name: string; value: number; color: string }[];
  };
}

export const AdminGeoOverview = () => {
  const { t } = useTranslation();

  const { data, isLoading, isError } = useQuery<GeoData>({
    queryKey: ["admin-geodata"],
    queryFn: async () => {
      const res = await fetch("/api/admin/geodata");
      if (!res.ok) throw new Error("Failed to fetch geodata");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="grid md:grid-cols-3 gap-6 animate-pulse">
        <div className="md:col-span-2 h-[500px] bg-secondary/20 rounded-xl" />
        <div className="h-[500px] bg-secondary/20 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="border-destructive/50 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center py-10 text-destructive">
          <AlertCircle className="w-10 h-10 mb-4" />
          <p className="font-semibold">{t("admin.errors.geodataFailed", "Failed to load geographic analytics")}</p>
        </CardContent>
      </Card>
    );
  }

  const totalEntities = data.stats.zoneCount + data.stats.eventCount + data.stats.locationCount;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Globe className="w-6 h-6 text-primary" />
            {t("admin.geoOverview.title", "Geographic Overview")}
          </h2>
          <p className="text-muted-foreground">
            {t("admin.geoOverview.desc", "Detailed visualization of Sport Zones, Training Locations, and active Events.")}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
            {data.stats.zoneCount} {t("admin.geoOverview.zones", "Zones")}
          </Badge>
          <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20">
            {data.stats.eventCount} {t("admin.geoOverview.events", "Events")}
          </Badge>
          <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
            {data.stats.locationCount} {t("admin.geoOverview.locations", "Locations")}
          </Badge>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Map Section */}
        <Card className="lg:col-span-2 overflow-hidden border-border bg-card">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-primary" />
              {t("admin.geoOverview.mapView", "Interactive Geographic Distribution")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 h-[500px]">
            <TrainingMap 
              zones={data.mapData.zones}
              events={data.mapData.events}
              locations={data.mapData.locations}
            />
          </CardContent>
        </Card>

        {/* Analytics Section */}
        <div className="space-y-6">
          <Card className="border-border bg-card h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-primary" />
                {t("admin.geoOverview.distribution", "Entity Distribution")}
              </CardTitle>
              <CardDescription>
                {t("admin.geoOverview.distributionDesc", "Volume decomposition of mapped points.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.stats.distribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {data.stats.distribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip 
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }}
                      itemStyle={{ color: "hsl(var(--foreground))" }}
                    />
                    <ChartLegend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/20">
                  <span className="text-sm font-medium">{t("admin.geoOverview.totalPoints", "Total Points")}</span>
                  <span className="text-xl font-bold text-primary">{totalEntities}</span>
                </div>
                
                <p className="text-xs text-muted-foreground text-center italic">
                  {t("admin.geoOverview.updateNotice", "Data is synchronized with real-time community activity.")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
