"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Users, Loader2, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Zone { id: string; name: string }

// ─── API helpers ──────────────────────────────────────────────────────────────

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

function useCreateGuild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string; zone_id?: string }) =>
      apiFetch("/api/guilds", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["guilds"] });
      qc.invalidateQueries({ queryKey: ["user-guild"] });
    },
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

const CreateGuildFromProfile = () => {
  const { t } = useTranslation();
  const createGuild = useCreateGuild();
  const { toast } = useToast();
  const [open,        setOpen]        = useState(false);
  const [name,        setName]        = useState("");
  const [description, setDescription] = useState("");
  const [zoneId,      setZoneId]      = useState("");

  const { data: zones } = useQuery<Zone[]>({
    queryKey: ["sport-zones"],
    queryFn:  () => apiFetch<Zone[]>("/api/zones"),
  });

  const handleCreate = async () => {
    if (!name.trim() || !zoneId) {
      toast({ title: t("guilds.fillAllFields", "Please fill all fields"), variant: "destructive" });
      return;
    }
    try {
      await createGuild.mutateAsync({ name, description, zone_id: zoneId });
      toast({ title: t("guilds.guildCreated", "Guild created!") });
      setOpen(false);
      setName("");
      setDescription("");
      setZoneId("");
    } catch (e: unknown) {
      toast({ title: t("guilds.error", "Error"), description: e instanceof Error ? e.message : t("guilds.createFailed", "Failed to create guild"), variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          <Plus className="w-4 h-4 mr-2" /> {t("guilds.createAGuild", "Create a Guild")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" /> {t("guilds.createNewGuild", "Create New Guild")}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t("guilds.guildNameLabel", "Guild Name")}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("guilds.guildNamePlaceholder", "My Awesome Guild")}
              className="bg-secondary border-border"
            />
          </div>
          <div className="space-y-2">
            <Label>{t("guilds.sportZoneLabel", "Sport Zone")}</Label>
            <Select value={zoneId} onValueChange={setZoneId}>
              <SelectTrigger className="bg-secondary border-border">
                <SelectValue placeholder={t("guilds.selectZonePlaceholder", "Select zone") as string} />
              </SelectTrigger>
              <SelectContent>
                {zones?.map((z) => (
                  <SelectItem key={z.id} value={z.id}>{t(`zone.${z.id}`, z.name)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t("guilds.descriptionLabel", "Description")}</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("guilds.descriptionPlaceholder", "Describe your guild...")}
              className="bg-secondary border-border"
            />
          </div>
          <Button onClick={handleCreate} disabled={createGuild.isPending} className="w-full">
            {createGuild.isPending
              ? <Loader2 className="w-4 h-4 animate-spin mr-2" />
              : <Users className="w-4 h-4 mr-2" />}
            {t("guilds.createGuild", "Create Guild")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreateGuildFromProfile;