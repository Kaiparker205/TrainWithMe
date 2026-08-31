// components/admin/AppSettingsPanel.tsx
"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Type, Globe, Settings, Save, HelpCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

// ─── API helper ──────────────────────────────────────────────────────────────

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

// ─── Default settings ────────────────────────────────────────────────────────

const defaultSettings: Record<string, string> = {
  app_name: "SportZone",
  app_tagline: "Your Ultimate Sports Platform",
  default_language: "en",
  primary_color: "#22c55e",
  enable_registration: "true",
  maintenance_mode: "false",
  drivejs_dashboard_tour_enabled: "true",
  drivejs_ai_coach_tour_enabled: "true",
  drivejs_guilds_tour_enabled: "true",
  drivejs_leaderboards_tour_enabled: "true",
  drivejs_map_tour_enabled: "true",
  drivejs_zones_tour_enabled: "true",
};

// ─── Component ───────────────────────────────────────────────────────────────

export const AppSettingsPanel = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Fetch settings from API
  const { data: settings, isLoading } = useQuery({
    queryKey: ["app-settings"],
    queryFn: () => apiFetch<Record<string, string>>("/api/admin/settings"),
  });

  const [form, setForm] = useState<Record<string, string>>(defaultSettings);

  useEffect(() => {
    if (settings) {
      setForm({ ...defaultSettings, ...settings });
    }
  }, [settings]);

  // Mutation for saving a single setting
  const saveSetting = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      apiFetch("/api/admin/settings", {
        method: "POST",
        body: JSON.stringify({ key, value }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-settings"] });
    },
  });

  const handleSaveAll = async () => {
    try {
      // Save each changed setting (or all settings)
      await Promise.all(
        Object.entries(form).map(([key, value]) =>
          saveSetting.mutateAsync({ key, value })
        )
      );
      toast.success(t("admin.settings.saveSuccess", "Settings saved successfully"));
    } catch (e: any) {
      toast.error(e.message || t("admin.settings.saveError", "Failed to save settings"));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* App Branding */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Type className="w-5 h-5" />
            {t("admin.settings.branding", "App Branding")}
          </CardTitle>
          <CardDescription>{t("admin.settings.brandingDesc", "Control your app name and tagline")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>{t("admin.settings.appName", "App Name")}</Label>
            <Input
              value={form.app_name}
              onChange={(e) => setForm({ ...form, app_name: e.target.value })}
              placeholder={t("admin.settings.appNamePlaceholder", "Your App Name")}
            />
          </div>
          <div>
            <Label>{t("admin.settings.tagline", "Tagline")}</Label>
            <Input
              value={form.app_tagline}
              onChange={(e) => setForm({ ...form, app_tagline: e.target.value })}
              placeholder={t("admin.settings.taglinePlaceholder", "Your app tagline...")}
            />
          </div>
        </CardContent>
      </Card>

      {/* Language & Localization */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            {t("admin.settings.langTrans", "Language & Translations")}
          </CardTitle>
          <CardDescription>{t("admin.settings.langTransDesc", "Control default language and localization")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>{t("admin.settings.defLang", "Default Language")}</Label>
            <Select
              value={form.default_language}
              onValueChange={(v) => setForm({ ...form, default_language: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="ar">العربية</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>{t("admin.settings.enableReg", "Enable User Registration")}</Label>
            <Select
              value={form.enable_registration}
              onValueChange={(v) => setForm({ ...form, enable_registration: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="true">{t("admin.settings.enabled", "Enabled")}</SelectItem>
                <SelectItem value="false">{t("admin.settings.disabled", "Disabled")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* System Settings */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            {t("admin.settings.system", "System Settings")}
          </CardTitle>
          <CardDescription>{t("admin.settings.systemDesc", "Platform-wide configuration")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>{t("admin.settings.maintMode", "Maintenance Mode")}</Label>
            <Select
              value={form.maintenance_mode}
              onValueChange={(v) => setForm({ ...form, maintenance_mode: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="false">{t("admin.settings.disabled", "Disabled")}</SelectItem>
                <SelectItem value="true">{t("admin.settings.enabled", "Enabled")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Drive.js Tour Settings */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5" />
            {t("admin.settings.drivejs", "Drive.js Tour Settings")}
          </CardTitle>
          <CardDescription>{t("admin.settings.drivejsDesc", "Control interactive tours for each page")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="drivejs-dashboard">{t("admin.settings.dashboardTour", "Dashboard Tour")}</Label>
            <Switch
              id="drivejs-dashboard"
              checked={form.drivejs_dashboard_tour_enabled === "true"}
              onCheckedChange={(checked) => setForm({ ...form, drivejs_dashboard_tour_enabled: checked ? "true" : "false" })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="drivejs-ai-coach">{t("admin.settings.aiCoachTour", "AI Coach Tour")}</Label>
            <Switch
              id="drivejs-ai-coach"
              checked={form.drivejs_ai_coach_tour_enabled === "true"}
              onCheckedChange={(checked) => setForm({ ...form, drivejs_ai_coach_tour_enabled: checked ? "true" : "false" })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="drivejs-guilds">{t("admin.settings.guildsTour", "Guilds Tour")}</Label>
            <Switch
              id="drivejs-guilds"
              checked={form.drivejs_guilds_tour_enabled === "true"}
              onCheckedChange={(checked) => setForm({ ...form, drivejs_guilds_tour_enabled: checked ? "true" : "false" })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="drivejs-leaderboards">{t("admin.settings.leaderboardsTour", "Leaderboards Tour")}</Label>
            <Switch
              id="drivejs-leaderboards"
              checked={form.drivejs_leaderboards_tour_enabled === "true"}
              onCheckedChange={(checked) => setForm({ ...form, drivejs_leaderboards_tour_enabled: checked ? "true" : "false" })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="drivejs-map">{t("admin.settings.mapTour", "Map Tour")}</Label>
            <Switch
              id="drivejs-map"
              checked={form.drivejs_map_tour_enabled === "true"}
              onCheckedChange={(checked) => setForm({ ...form, drivejs_map_tour_enabled: checked ? "true" : "false" })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="drivejs-zones">{t("admin.settings.zonesTour", "Zones Tour")}</Label>
            <Switch
              id="drivejs-zones"
              checked={form.drivejs_zones_tour_enabled === "true"}
              onCheckedChange={(checked) => setForm({ ...form, drivejs_zones_tour_enabled: checked ? "true" : "false" })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <Card className="bg-card border-border flex items-center justify-center">
        <CardContent className="pt-6">
          <Button onClick={handleSaveAll} size="lg" className="w-full">
            <Save className="w-5 h-5 mr-2" />
            {t("admin.settings.saveAll", "Save All Settings")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};