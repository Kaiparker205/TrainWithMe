"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { DollarSign, Plus, Pencil, Trash2, Loader2, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { format } from "date-fns";

interface ExchangeRate {
  id: string;
  currency: string;
  rate: number;
  updatedAt: string;
}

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

const CURRENCY_LABELS: Record<string, string> = {
  USD: "US Dollar", EUR: "Euro", GBP: "British Pound",
  MAD: "Moroccan Dirham", DZD: "Algerian Dinar", TND: "Tunisian Dinar",
  SAR: "Saudi Riyal", AED: "UAE Dirham", EGP: "Egyptian Pound",
  TRY: "Turkish Lira", CAD: "Canadian Dollar", CHF: "Swiss Franc",
  JPY: "Japanese Yen", CNY: "Chinese Yuan",
};

export const ExchangeRatesPanel = () => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [editRate, setEditRate] = useState<ExchangeRate | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newCurrency, setNewCurrency] = useState("");
  const [newRate, setNewRate] = useState("");
  const [editValue, setEditValue] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: rates, isLoading } = useQuery<ExchangeRate[]>({
    queryKey: ["admin-exchange-rates"],
    queryFn: () => apiFetch<ExchangeRate[]>("/api/admin/exchange-rates"),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-exchange-rates"] });
    qc.invalidateQueries({ queryKey: ["exchange-rates"] });
  };

  const saveMutation = useMutation({
    mutationFn: ({ currency, rate }: { currency: string; rate: number }) =>
      apiFetch("/api/admin/exchange-rates", {
        method: "POST",
        body: JSON.stringify({ currency, rate }),
      }),
    onSuccess: () => {
      invalidate();
      setCreateOpen(false);
      setNewCurrency("");
      setNewRate("");
      toast.success(t("admin.rates.saved", "Rate saved"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, rate }: { id: string; rate: number }) =>
      apiFetch(`/api/admin/exchange-rates/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ rate }),
      }),
    onSuccess: () => {
      invalidate();
      setEditRate(null);
      toast.success(t("admin.rates.updated", "Rate updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/admin/exchange-rates/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      invalidate();
      setDeleteId(null);
      toast.success(t("admin.rates.deleted", "Rate deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEdit = (rate: ExchangeRate) => {
    setEditRate(rate);
    setEditValue(String(rate.rate));
  };

  return (
    <>
      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary" />
                {t("admin.rates.title", "Exchange Rates")}
              </CardTitle>
              <CardDescription>
                {t("admin.rates.desc", "Manage USD-based exchange rates used for currency conversion")}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  qc.invalidateQueries({ queryKey: ["admin-exchange-rates"] });
                  toast.success(t("admin.rates.refreshed", "Refreshed"));
                }}
              >
                <RefreshCw className="w-4 h-4 me-1" />
                {t("admin.rates.refresh", "Refresh")}
              </Button>
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4 me-1" />
                {t("admin.rates.addRate", "Add Rate")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <p className="text-xs text-muted-foreground mb-4">
                {t("admin.rates.baseNote", "All rates are relative to 1 USD (USD = 1.0)")}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {rates?.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/30"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-xs">{r.currency}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {CURRENCY_LABELS[r.currency] ?? r.currency}
                        </span>
                      </div>
                      <p className="text-lg font-bold mt-0.5">{r.rate.toFixed(4)}</p>
                      <p className="text-xs text-muted-foreground">
                        {t("admin.rates.updated", "Updated")}: {format(new Date(r.updatedAt), "MMM dd, HH:mm")}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(r)}>
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-400 hover:text-red-300"
                        onClick={() => setDeleteId(r.id)}
                        disabled={r.currency === "USD"}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {!rates?.length && (
                <p className="text-center text-muted-foreground py-10">
                  {t("admin.rates.empty", "No rates yet. Add rates to enable currency conversion.")}
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.rates.addRate", "Add Exchange Rate")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{t("admin.rates.currency", "Currency Code (e.g. EUR)")}</Label>
              <Input
                value={newCurrency}
                onChange={(e) => setNewCurrency(e.target.value.toUpperCase())}
                placeholder="USD"
                maxLength={3}
                className="font-mono uppercase mt-1"
              />
            </div>
            <div>
              <Label>{t("admin.rates.rateLabel", "Rate (relative to 1 USD)")}</Label>
              <Input
                type="number"
                step="0.0001"
                value={newRate}
                onChange={(e) => setNewRate(e.target.value)}
                placeholder="1.0"
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              disabled={!newCurrency || !newRate || saveMutation.isPending}
              onClick={() => saveMutation.mutate({ currency: newCurrency, rate: Number(newRate) })}
            >
              {saveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin me-2" />}
              {t("common.save", "Save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editRate} onOpenChange={(v) => { if (!v) setEditRate(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("admin.rates.editRate", "Edit Rate")} — {editRate?.currency}
            </DialogTitle>
          </DialogHeader>
          <div>
            <Label>{t("admin.rates.rateLabel", "Rate (relative to 1 USD)")}</Label>
            <Input
              type="number"
              step="0.0001"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="mt-1"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRate(null)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              disabled={!editValue || updateMutation.isPending}
              onClick={() => editRate && updateMutation.mutate({ id: editRate.id, rate: Number(editValue) })}
            >
              {updateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin me-2" />}
              {t("common.save", "Save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteId} onOpenChange={(v) => { if (!v) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.rates.deleteConfirm", "Delete this rate?")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t("admin.rates.deleteWarning", "Currency conversion will fall back to the default rates.")}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin me-2" />}
              {t("common.delete", "Delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
