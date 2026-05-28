"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Bell, Plus, Trash2, Megaphone, AlertCircle, Info, CheckCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { format } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Announcement {
  id: string;
  title: string;
  content: string;
  announcement_type: string;
  is_active: boolean;
  start_time: string | null;
  end_time: string | null;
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

// ─── Hook ─────────────────────────────────────────────────────────────────────

const useAnnouncements = () =>
  useQuery<Announcement[]>({
    queryKey: ["admin-announcements"],
    queryFn: () => apiFetch<Announcement[]>("/api/admin/announcements"),
  });

// ─── Styling maps ─────────────────────────────────────────────────────────────

const typeIcons: Record<string, React.ReactNode> = {
  info:         <Info         className="w-4 h-4 text-blue-400"   />,
  warning:      <AlertCircle  className="w-4 h-4 text-yellow-400" />,
  success:      <CheckCircle  className="w-4 h-4 text-green-400"  />,
  announcement: <Megaphone    className="w-4 h-4 text-purple-400" />,
};

const typeColors: Record<string, string> = {
  info:         "bg-blue-500/20 text-blue-400",
  warning:      "bg-yellow-500/20 text-yellow-400",
  success:      "bg-green-500/20 text-green-400",
  announcement: "bg-purple-500/20 text-purple-400",
};

// ─── Component ────────────────────────────────────────────────────────────────

export const SystemAnnouncements = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: announcements, isLoading } = useAnnouncements();
  const { options: announcementTypeOptions } = useCodeOptions("ANNOUNCEMENT_TYPE");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    announcement_type: "info",
    is_active: true,
    start_time: "",
    end_time: "",
  });

  const createAnnouncement = useMutation({
    mutationFn: () =>
      apiFetch("/api/admin/announcements", {
        method: "POST",
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      toast.success(t("admin.ann.success", "Announcement created"));
      setDialogOpen(false);
      setForm({ title: "", content: "", announcement_type: "info", is_active: true, start_time: "", end_time: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiFetch(`/api/admin/announcements/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-announcements"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteAnnouncement = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/admin/announcements/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
      toast.success(t("admin.ann.deleted", "Announcement deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              {t("admin.ann.title", "System Announcements")}
            </CardTitle>
            <CardDescription>{t("admin.ann.desc", "Send platform-wide notifications and announcements")}</CardDescription>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-1" /> {t("admin.ann.new", "New Announcement")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("admin.ann.createTitle", "Create Announcement")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>{t("admin.ann.annTitle", "Title")}</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder={t("admin.ann.annTitlePlaceholder", "Announcement title...")}
                  />
                </div>
                <div>
                  <Label>{t("admin.ann.annContent", "Content")}</Label>
                  <Textarea
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    placeholder={t("admin.ann.annContentPlaceholder", "Write your announcement...")}
                    rows={4}
                  />
                </div>
                <div>
                  <Label>{t("admin.ann.annType", "Type")}</Label>
                  <Select
                    value={form.announcement_type}
                    onValueChange={(v) => setForm({ ...form, announcement_type: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {announcementTypeOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>{t("admin.ann.startTime", "Start Time")}</Label>
                    <Input
                      type="datetime-local"
                      value={form.start_time}
                      onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>{t("admin.ann.endTime", "End Time")}</Label>
                    <Input
                      type="datetime-local"
                      value={form.end_time}
                      onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => createAnnouncement.mutate()}
                  disabled={!form.title || !form.content || createAnnouncement.isPending}
                >
                  {t("admin.ann.createBtn", "Create Announcement")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-3">
            {announcements?.map((a) => (
              <div
                key={a.id}
                className={`p-4 rounded-lg border ${
                  a.is_active ? "border-border" : "border-border/50 opacity-60"
                } bg-secondary/30`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className={typeColors[a.announcement_type]}>
                        <span className="flex items-center gap-1">
                          {typeIcons[a.announcement_type]}
                          {a.announcement_type}
                        </span>
                      </Badge>
                      <h4 className="font-medium">{a.title}</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">{a.content}</p>
                    <div className="text-xs text-muted-foreground mt-2 space-y-0.5">
                      <p>{t("admin.ann.createdAt", "Created")}: {format(new Date(a.created_at), "MMM dd, yyyy HH:mm")}</p>
                      {a.start_time && (
                        <p>{t("admin.ann.startTime", "Start Time")}: {format(new Date(a.start_time), "MMM dd, yyyy HH:mm")}</p>
                      )}
                      {a.end_time && (
                        <p>{t("admin.ann.endTime", "End Time")}: {format(new Date(a.end_time), "MMM dd, yyyy HH:mm")}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={a.is_active}
                      onCheckedChange={(checked) =>
                        toggleActive.mutate({ id: a.id, is_active: checked })
                      }
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-400"
                      onClick={() => deleteAnnouncement.mutate(a.id)}
                      disabled={deleteAnnouncement.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {(!announcements || announcements.length === 0) && (
              <p className="text-center text-muted-foreground py-8">{t("admin.ann.noAnn", "No announcements yet")}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};