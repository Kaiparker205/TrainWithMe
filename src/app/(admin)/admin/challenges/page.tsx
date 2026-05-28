"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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

interface Challenge {
  id: string;
  title: string;
  description: string | null;
  challenge_type: string;
  target_value: number;
  xp_reward: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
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

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const defaultForm = {
  title: "",
  description: "",
  challenge_type: "workout_count",
  target_value: 10,
  xp_reward: 100,
  start_date: "",
  end_date: "",
  is_active: true,
};

export default function ChallengesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: challenges, isLoading: loadingChallenges } = useQuery<Challenge[]>({
    queryKey: ["admin-challenges"],
    queryFn: () => apiFetch<Challenge[]>("/api/challenges"),
  });

  const { options: challengeTypeOptions } = useCodeOptions("CHALLENGE_TYPE");

  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [form, setForm] = useState(defaultForm);

  const resetForm = () => {
    setForm(defaultForm);
    setEditingChallenge(null);
  };

  const openEdit = (challenge: Challenge) => {
    setEditingChallenge(challenge);
    setForm({
      title: challenge.title,
      description: challenge.description ?? "",
      challenge_type: challenge.challenge_type,
      target_value: challenge.target_value,
      xp_reward: challenge.xp_reward,
      start_date: challenge.start_date,
      end_date: challenge.end_date,
      is_active: challenge.is_active,
    });
    setDialogOpen(true);
  };

  const createChallenge = useMutation({
    mutationFn: (data: typeof form) =>
      apiFetch("/api/challenges", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-challenges"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      toast.success(t("admin.challengeCreated"));
      setDialogOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateChallenge = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof form }) =>
      apiFetch(`/api/challenges/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-challenges"] });
      toast.success(t("admin.challengeUpdated"));
      setDialogOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteChallenge = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/challenges/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-challenges"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      toast.success(t("admin.challengeDeleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle>{t("admin.manageChallenges")}</CardTitle>
            <CardDescription>{t("admin.manageChallengesDesc")}</CardDescription>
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
                {t("admin.createChallenge")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editingChallenge ? t("admin.editChallenge") : t("admin.createChallenge")}
                </DialogTitle>
                <DialogDescription>
                  {editingChallenge ? t("admin.editChallengeDesc") : t("admin.createChallengeDesc")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-4 max-h-[60vh] overflow-y-auto">
                <div>
                  <Label>{t("admin.title")}</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder={t("admin.challengeTitlePlaceholder")}
                  />
                </div>
                <div>
                  <Label>{t("admin.description")}</Label>
                  <Textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder={t("admin.challengeDescPlaceholder")}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{t("admin.challengeType")}</Label>
                    <Select
                      value={form.challenge_type}
                      onValueChange={(v) => setForm({ ...form, challenge_type: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {challengeTypeOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>{t("admin.targetValue")}</Label>
                    <Input
                      type="number"
                      value={form.target_value}
                      onChange={(e) =>
                        setForm({ ...form, target_value: parseInt(e.target.value) || 0 })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{t("admin.xpReward")}</Label>
                    <Input
                      type="number"
                      value={form.xp_reward}
                      onChange={(e) =>
                        setForm({ ...form, xp_reward: parseInt(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-6">
                    <Switch
                      checked={form.is_active}
                      onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                    />
                    <Label>{t("admin.active")}</Label>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{t("admin.startDate")}</Label>
                    <Input
                      type="date"
                      value={form.start_date}
                      onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>{t("admin.endDate")}</Label>
                    <Input
                      type="date"
                      value={form.end_date}
                      onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() =>
                    editingChallenge
                      ? updateChallenge.mutate({ id: editingChallenge.id, data: form })
                      : createChallenge.mutate(form)
                  }
                  disabled={createChallenge.isPending || updateChallenge.isPending}
                >
                  {editingChallenge ? t("admin.save") : t("admin.create")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {loadingChallenges ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.challenge")}</TableHead>
                  <TableHead>{t("admin.type")}</TableHead>
                  <TableHead>{t("admin.target")}</TableHead>
                  <TableHead>{t("admin.reward")}</TableHead>
                  <TableHead>{t("admin.status")}</TableHead>
                  <TableHead>{t("admin.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {challenges?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((ch) => (
                  <TableRow key={ch.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{ch.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {ch.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{ch.challenge_type}</Badge>
                    </TableCell>
                    <TableCell>{ch.target_value}</TableCell>
                    <TableCell>
                      <span className="text-primary font-medium">{ch.xp_reward} XP</span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          ch.is_active
                            ? "bg-green-500/20 text-green-400"
                            : "bg-gray-500/20 text-gray-400"
                        }
                      >
                        {ch.is_active ? t("admin.active") : t("admin.inactive")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(ch)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteChallenge.mutate(ch.id)}
                          disabled={deleteChallenge.isPending}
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
              total={challenges?.length ?? 0}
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
