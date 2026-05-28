"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Edit, Trash2 } from "lucide-react";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 10;
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type SportCategory = "fitness" | "team_sports" | "combat_sports" | "outdoor_sports";

interface Zone {
  id: string;
  name: string;
  description: string | null;
  category: SportCategory;
  icon: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  member_count: number | null;
  created_at: string;
}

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

// ─── Styling ──────────────────────────────────────────────────────────────────

const categoryColors: Record<SportCategory, string> = {
  fitness: "bg-green-500/20 text-green-400",
  team_sports: "bg-blue-500/20 text-blue-400",
  combat_sports: "bg-red-500/20 text-red-400",
  outdoor_sports: "bg-amber-500/20 text-amber-400",
};

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ZonesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: zones, isLoading: loadingZones } = useQuery<Zone[]>({
    queryKey: ["admin-zones"],
    queryFn: () => apiFetch<Zone[]>("/api/zones"),
  });

  const { options: sportCategoryOptions } = useCodeOptions("SPORT_CATEGORY");

  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "fitness" as SportCategory,
    icon: "💪",
    latitude: "" as string | number,
    longitude: "" as string | number,
    address: "",
  });

  const resetForm = () => {
    setForm({ 
      name: "", 
      description: "", 
      category: "fitness", 
      icon: "💪",
      latitude: "",
      longitude: "",
      address: "",
    });
    setEditingZone(null);
  };

  const openEdit = (zone: Zone) => {
    setEditingZone(zone);
    setForm({
      name: zone.name,
      description: zone.description ?? "",
      category: zone.category,
      icon: zone.icon ?? "💪",
      latitude: zone.latitude ?? "",
      longitude: zone.longitude ?? "",
      address: zone.address ?? "",
    });
    setDialogOpen(true);
  };

  const createZone = useMutation({
    mutationFn: (data: typeof form) =>
      apiFetch("/api/zones", { 
        method: "POST", 
        body: JSON.stringify({
          ...data,
          latitude: data.latitude === "" ? null : Number(data.latitude),
          longitude: data.longitude === "" ? null : Number(data.longitude),
        }) 
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-zones"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      toast.success(t("admin.zoneCreated"));
      setDialogOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateZone = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof form }) =>
      apiFetch(`/api/zones/${id}`, { 
        method: "PATCH", 
        body: JSON.stringify({
          ...data,
          latitude: data.latitude === "" ? null : Number(data.latitude),
          longitude: data.longitude === "" ? null : Number(data.longitude),
        }) 
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-zones"] });
      toast.success(t("admin.zoneUpdated"));
      setDialogOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteZone = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/zones/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-zones"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      toast.success(t("admin.zoneDeleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle>{t("admin.manageZones")}</CardTitle>
            <CardDescription>{t("admin.manageZonesDesc")}</CardDescription>
          </div>
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) resetForm();
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                {t("admin.createZone")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingZone ? t("admin.editZone") : t("admin.createZone")}
                </DialogTitle>
                <DialogDescription>
                  {editingZone ? t("admin.editZoneDesc") : t("admin.createZoneDesc")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <Label>{t("admin.zoneName")}</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={t("admin.zoneNamePlaceholder")}
                  />
                </div>
                <div>
                  <Label>{t("admin.description")}</Label>
                  <Textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder={t("admin.zoneDescPlaceholder")}
                  />
                </div>
                <div>
                  <Label>{t("admin.category")}</Label>
                  <Select
                    value={form.category}
                    onValueChange={(v) => setForm({ ...form, category: v as SportCategory })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sportCategoryOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{t("admin.icon")}</Label>
                  <Input
                    value={form.icon}
                    onChange={(e) => setForm({ ...form, icon: e.target.value })}
                    placeholder="💪"
                  />
                </div>
                <div>
                  <Label>{t("admin.address", "Address")}</Label>
                  <Input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder={t("admin.addressPlaceholder", "123 Sport St, City")}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{t("admin.latitude", "Latitude")}</Label>
                    <Input
                      type="number"
                      step="any"
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                      placeholder="40.7128"
                    />
                  </div>
                  <div>
                    <Label>{t("admin.longitude", "Longitude")}</Label>
                    <Input
                      type="number"
                      step="any"
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                      placeholder="-74.0060"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() =>
                    editingZone
                      ? updateZone.mutate({ id: editingZone.id, data: form })
                      : createZone.mutate(form)
                  }
                  disabled={createZone.isPending || updateZone.isPending}
                >
                  {editingZone ? t("admin.save") : t("admin.create")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {loadingZones ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.zone")}</TableHead>
                  <TableHead>{t("admin.category")}</TableHead>
                  <TableHead>{t("admin.members")}</TableHead>
                  <TableHead>{t("admin.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {zones?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((zone) => (
                  <TableRow key={zone.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{zone.icon}</span>
                        <div>
                          <Link 
                            href={`/zones/${zone.id}`} 
                            target="_blank"
                            className="font-medium hover:text-primary hover:underline transition-colors"
                          >
                            {zone.name}
                          </Link>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {zone.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={categoryColors[zone.category]}>
                        {zone.category?.replace("_", " ") ?? "—"}
                      </Badge>
                    </TableCell>
                    <TableCell>{zone.member_count ?? 0}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(zone)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteZone.mutate(zone.id)}
                          disabled={deleteZone.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              total={zones?.length ?? 0}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
