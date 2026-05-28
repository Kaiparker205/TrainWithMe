"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CreditCard, Search, Loader2, Crown, AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";

interface SubscriptionRow {
  id: string;
  userId: string;
  userEmail: string;
  userName: string | null;
  userImage: string | null;
  status: string;
  planName: string;
  planSlug: string | null;
  priceId: string;
  productId: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string;
  createdAt: string;
}

async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(res.statusText);
  return res.json();
}

const STATUS_COLORS: Record<string, string> = {
  active:    "bg-green-500/20 text-green-400 border-green-500/30",
  trialing:  "bg-blue-500/20 text-blue-400 border-blue-500/30",
  past_due:  "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  canceled:  "bg-red-500/20 text-red-400 border-red-500/30",
  unpaid:    "bg-orange-500/20 text-orange-400 border-orange-500/30",
  paused:    "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

export const SubscriptionsPanel = () => {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data: subscriptions, isLoading } = useQuery<SubscriptionRow[]>({
    queryKey: ["admin-subscriptions", statusFilter],
    queryFn: () =>
      apiFetch<SubscriptionRow[]>(`/api/admin/subscriptions?status=${statusFilter}`),
  });

  const filtered = subscriptions?.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.userEmail.toLowerCase().includes(q) ||
      (s.userName?.toLowerCase().includes(q) ?? false) ||
      s.planName.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q)
    );
  });

  const stats = {
    active: subscriptions?.filter((s) => s.status === "active").length ?? 0,
    trialing: subscriptions?.filter((s) => s.status === "trialing").length ?? 0,
    cancelingAtEnd: subscriptions?.filter((s) => s.cancelAtPeriodEnd).length ?? 0,
    total: subscriptions?.length ?? 0,
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: t("admin.subs.total", "Total"), value: stats.total, color: "text-foreground" },
          { label: t("admin.subs.active", "Active"), value: stats.active, color: "text-green-400" },
          { label: t("admin.subs.trialing", "Trialing"), value: stats.trialing, color: "text-blue-400" },
          { label: t("admin.subs.canceling", "Canceling"), value: stats.cancelingAtEnd, color: "text-yellow-400" },
        ].map(({ label, value, color }) => (
          <Card key={label} className="bg-card border-border">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={`text-2xl font-bold ${color}`}>{isLoading ? "…" : value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" />
                {t("admin.subs.title", "User Subscriptions")}
              </CardTitle>
              <CardDescription>
                {t("admin.subs.desc", "View all active and past subscriptions")}
              </CardDescription>
            </div>
            <div className="flex gap-2 flex-wrap">
              <div className="relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="ps-9 w-48"
                  placeholder={t("admin.subs.search", "Search user or plan…")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.subs.allStatuses", "All Statuses")}</SelectItem>
                  <SelectItem value="active">{t("admin.subs.statusActive", "Active")}</SelectItem>
                  <SelectItem value="trialing">{t("admin.subs.statusTrialing", "Trialing")}</SelectItem>
                  <SelectItem value="past_due">{t("admin.subs.statusPastDue", "Past Due")}</SelectItem>
                  <SelectItem value="canceled">{t("admin.subs.statusCanceled", "Canceled")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-2">
              {filtered?.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border bg-secondary/30 flex-wrap"
                >
                  {/* User info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="w-9 h-9 flex-shrink-0">
                      <AvatarImage src={sub.userImage ?? undefined} />
                      <AvatarFallback>
                        {(sub.userName ?? sub.userEmail).charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {sub.userName ?? sub.userEmail}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{sub.userEmail}</p>
                    </div>
                  </div>

                  {/* Plan */}
                  <div className="flex items-center gap-2">
                    {sub.planSlug === "vip" && <Crown className="w-4 h-4 text-yellow-400" />}
                    <span className="text-sm font-medium">{sub.planName}</span>
                  </div>

                  {/* Status */}
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={STATUS_COLORS[sub.status] ?? "bg-gray-500/20 text-gray-400"}
                    >
                      {sub.status}
                    </Badge>
                    {sub.cancelAtPeriodEnd && (
                      <Badge variant="outline" className="bg-yellow-500/10 text-yellow-400 border-yellow-500/30 text-xs">
                        <AlertCircle className="w-3 h-3 me-1" />
                        {t("admin.subs.cancelingAtEnd", "Cancels at end")}
                      </Badge>
                    )}
                  </div>

                  {/* Dates */}
                  <div className="text-xs text-muted-foreground text-end">
                    <p>{t("admin.subs.renewsOn", "Renews")}: {format(new Date(sub.currentPeriodEnd), "MMM dd, yyyy")}</p>
                    <p className="font-mono truncate max-w-[180px]" title={sub.id}>
                      {sub.id.slice(0, 20)}…
                    </p>
                  </div>
                </div>
              ))}

              {!filtered?.length && (
                <p className="text-center text-muted-foreground py-10">
                  {t("admin.subs.empty", "No subscriptions found")}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
