"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  CreditCard, Plus, Trash2, Pencil, Crown,
  GripVertical, ChevronUp, ChevronDown, Loader2, Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

// ─── Stripe types ─────────────────────────────────────────────────────────────

interface StripePrice {
  id: string;
  nickname: string | null;
  unit_amount: number | null;
  currency: string;
  recurring: { interval: string } | null;
}

interface StripeProduct {
  id: string;
  name: string;
  description: string | null;
  prices: StripePrice[];
}

function useStripeProducts() {
  return useQuery<StripeProduct[]>({
    queryKey: ["admin-stripe-products"],
    queryFn: () =>
      fetch("/api/admin/stripe/products").then((r) => {
        if (!r.ok) throw new Error("Failed to fetch Stripe products");
        return r.json();
      }),
    staleTime: 1000 * 60 * 5,
  });
}

function formatStripeAmount(amount: number | null, currency: string) {
  if (amount === null) return "";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Feature {
  id?: string;
  descEng: string;
  descFr: string;
  descAr: string;
  order: number;
}

interface Plan {
  id: string;
  slug: string;
  nameEng: string;
  nameFr: string;
  nameAr: string;
  monthlyPriceUsd: number;
  yearlyPriceUsd: number;
  stripeProductId: string | null;
  stripePriceIdMonthly: string | null;
  stripePriceIdYearly: string | null;
  stripeMode: string;
  isPopular: boolean;
  isActive: boolean;
  order: number;
  link: string;
  ctaEng: string | null;
  ctaFr: string | null;
  ctaAr: string | null;
  features: Feature[];
}

type PlanFormData = Omit<Plan, "id">;

const emptyPlan = (): PlanFormData => ({
  slug: "",
  nameEng: "", nameFr: "", nameAr: "",
  monthlyPriceUsd: 0, yearlyPriceUsd: 0,
  stripeProductId: "",
  stripePriceIdMonthly: "", stripePriceIdYearly: "",
  stripeMode: "subscription",
  isPopular: false, isActive: true,
  order: 0,
  link: "/auth",
  ctaEng: "", ctaFr: "", ctaAr: "",
  features: [],
});

const emptyFeature = (): Feature => ({ descEng: "", descFr: "", descAr: "", order: 0 });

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

// ─── Feature Row ──────────────────────────────────────────────────────────────

const FeatureRow = ({
  feature,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  feature: Feature;
  index: number;
  total: number;
  onChange: (f: Feature) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) => (
  <div className="flex gap-2 items-start p-3 rounded-lg border border-border bg-secondary/30">
    <div className="flex flex-col gap-1 pt-1">
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={index === 0}
        className="text-muted-foreground hover:text-foreground disabled:opacity-30"
      >
        <ChevronUp className="w-3 h-3" />
      </button>
      <GripVertical className="w-3 h-3 text-muted-foreground" />
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={index === total - 1}
        className="text-muted-foreground hover:text-foreground disabled:opacity-30"
      >
        <ChevronDown className="w-3 h-3" />
      </button>
    </div>
    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
      <Input
        placeholder="English"
        value={feature.descEng}
        onChange={(e) => onChange({ ...feature, descEng: e.target.value })}
      />
      <Input
        placeholder="Français"
        value={feature.descFr}
        onChange={(e) => onChange({ ...feature, descFr: e.target.value })}
      />
      <Input
        placeholder="العربية"
        dir="rtl"
        value={feature.descAr}
        onChange={(e) => onChange({ ...feature, descAr: e.target.value })}
      />
    </div>
    <button
      type="button"
      onClick={onRemove}
      className="text-red-400 hover:text-red-300 mt-1"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  </div>
);

// ─── Create Stripe Product Dialog ────────────────────────────────────────────

interface NewPriceRow {
  amount: string;
  currency: string;
  interval: string;
  nickname: string;
}

const emptyPriceRow = (): NewPriceRow => ({
  amount: "",
  currency: "usd",
  interval: "month",
  nickname: "",
});

const CreateStripeProductDialog = ({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: (product: StripeProduct) => void;
}) => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceRows, setPriceRows] = useState<NewPriceRow[]>([emptyPriceRow()]);

  const reset = () => {
    setName("");
    setDescription("");
    setPriceRows([emptyPriceRow()]);
  };

  const handleOpenChange = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const updateRow = (i: number, patch: Partial<NewPriceRow>) =>
    setPriceRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const createMutation = useMutation({
    mutationFn: () =>
      fetch("/api/admin/stripe/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || undefined,
          prices: priceRows
            .filter((r) => r.amount)
            .map((r) => ({
              amount: Number(r.amount),
              currency: r.currency,
              interval: r.interval,
              nickname: r.nickname || undefined,
            })),
        }),
      }).then((res) => {
        if (!res.ok) throw new Error("Failed to create Stripe product");
        return res.json() as Promise<StripeProduct>;
      }),
    onSuccess: (product) => {
      qc.invalidateQueries({ queryKey: ["admin-stripe-products"] });
      toast.success(t("admin.stripe.productCreated", `Product "${product.name}" created in Stripe`));
      onCreated(product);
      handleOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const valid = name.trim() && priceRows.some((r) => Number(r.amount) > 0);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            {t("admin.stripe.createProduct", "Create Stripe Product")}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[65vh] pe-2">
          <div className="space-y-4">
            <div>
              <Label>{t("admin.stripe.productName", "Product Name")}</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VIP Membership"
                className="mt-1"
              />
            </div>
            <div>
              <Label>{t("admin.stripe.productDesc", "Description (optional)")}</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Access to VIP features…"
                className="mt-1"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>{t("admin.stripe.prices", "Prices")}</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPriceRows((r) => [...r, emptyPriceRow()])}
                >
                  <Plus className="w-3 h-3 me-1" />
                  {t("admin.stripe.addPrice", "Add Price")}
                </Button>
              </div>
              <div className="space-y-2">
                {priceRows.map((row, i) => (
                  <div key={i} className="p-3 rounded-lg border border-border bg-secondary/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        {t("admin.stripe.price", "Price")} #{i + 1}
                      </span>
                      {priceRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setPriceRows((r) => r.filter((_, idx) => idx !== i))}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">{t("admin.stripe.amount", "Amount (USD)")}</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={row.amount}
                          onChange={(e) => updateRow(i, { amount: e.target.value })}
                          placeholder="9.99"
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">{t("admin.stripe.billing", "Billing")}</Label>
                        <Select
                          value={row.interval}
                          onValueChange={(v) => updateRow(i, { interval: v })}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="month">{t("admin.stripe.monthly", "Monthly")}</SelectItem>
                            <SelectItem value="year">{t("admin.stripe.yearly", "Yearly")}</SelectItem>
                            <SelectItem value="one_time">{t("admin.stripe.oneTime", "One-time")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">{t("admin.stripe.nickname", "Nickname (optional)")}</Label>
                      <Input
                        value={row.nickname}
                        onChange={(e) => updateRow(i, { nickname: e.target.value })}
                        placeholder="Monthly VIP"
                        className="mt-1"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            disabled={!valid || createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin me-2" />}
            {t("admin.stripe.createInStripe", "Create in Stripe")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ─── Price Select ─────────────────────────────────────────────────────────────

const PriceSelect = ({
  label,
  value,
  onChange,
  productId,
  products,
  loadingStripe,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  productId: string | null;
  products: StripeProduct[] | undefined;
  loadingStripe: boolean;
  hint?: string;
}) => {
  const product = products?.find((p) => p.id === productId);
  const prices = product?.prices ?? [];

  return (
    <div>
      <Label>{label}</Label>
      {hint && <p className="text-xs text-muted-foreground mt-0.5 mb-1">{hint}</p>}
      {loadingStripe ? (
        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
        </div>
      ) : prices.length > 0 ? (
        <Select
          value={value || "__none__"}
          onValueChange={(v) => onChange(v === "__none__" ? "" : v)}
        >
          <SelectTrigger className="font-mono text-sm">
            <SelectValue placeholder="Select price…" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">
              <span className="text-muted-foreground italic">None</span>
            </SelectItem>
            {prices.map((price) => (
              <SelectItem key={price.id} value={price.id}>
                <div className="flex flex-col">
                  <span className="font-mono text-xs">{price.id}</span>
                  <span className="text-xs text-muted-foreground">
                    {price.recurring
                      ? `${formatStripeAmount(price.unit_amount, price.currency)}/${price.recurring.interval}`
                      : `${formatStripeAmount(price.unit_amount, price.currency)} one-time`}
                    {price.nickname && ` · ${price.nickname}`}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="price_..."
          className="font-mono text-sm mt-1"
        />
      )}
    </div>
  );
};

// ─── Plan Dialog ──────────────────────────────────────────────────────────────

const PlanDialog = ({
  open,
  onOpenChange,
  initial,
  onSave,
  saving,
  title,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: PlanFormData;
  onSave: (data: PlanFormData) => void;
  saving: boolean;
  title: string;
}) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<PlanFormData>(initial);
  const [createStripeOpen, setCreateStripeOpen] = useState(false);
  const { data: stripeProducts, isLoading: loadingStripe } = useStripeProducts();

  // Reset form when dialog opens with new initial data
  const handleOpenChange = (v: boolean) => {
    if (v) setForm(initial);
    onOpenChange(v);
  };

  const set = (patch: Partial<PlanFormData>) => setForm((f) => ({ ...f, ...patch }));

  const handleSelectProduct = (productId: string) => {
    if (!productId) {
      set({ stripeProductId: null, stripePriceIdMonthly: "", stripePriceIdYearly: "" });
      return;
    }
    const product = stripeProducts?.find((p) => p.id === productId);
    if (!product) return;

    // Auto-fill price IDs from this product's prices
    const monthlyPrice = product.prices.find(
      (p) => p.recurring?.interval === "month"
    );
    const yearlyPrice = product.prices.find(
      (p) => p.recurring?.interval === "year"
    );
    // One-time price (no recurring)
    const oneTimePrice = product.prices.find((p) => !p.recurring);

    set({
      stripeProductId: productId,
      stripePriceIdMonthly: monthlyPrice?.id ?? oneTimePrice?.id ?? form.stripePriceIdMonthly,
      stripePriceIdYearly: yearlyPrice?.id ?? form.stripePriceIdYearly,
      stripeMode: oneTimePrice && !monthlyPrice ? "payment" : "subscription",
    });
  };

  const addFeature = () =>
    set({ features: [...form.features, { ...emptyFeature(), order: form.features.length }] });

  const updateFeature = (i: number, f: Feature) =>
    set({ features: form.features.map((x, idx) => (idx === i ? f : x)) });

  const removeFeature = (i: number) =>
    set({ features: form.features.filter((_, idx) => idx !== i).map((f, idx) => ({ ...f, order: idx })) });

  const moveFeature = (i: number, dir: -1 | 1) => {
    const next = [...form.features];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    set({ features: next.map((f, idx) => ({ ...f, order: idx })) });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pe-2">
          <Tabs defaultValue="general" className="mt-2">
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="general">{t("admin.plans.tabGeneral", "General")}</TabsTrigger>
              <TabsTrigger value="pricing">{t("admin.plans.tabPricing", "Pricing")}</TabsTrigger>
              <TabsTrigger value="features">{t("admin.plans.tabFeatures", "Features")}</TabsTrigger>
            </TabsList>

            {/* General Tab */}
            <TabsContent value="general" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("admin.plans.slug", "Slug")}</Label>
                  <Input
                    value={form.slug}
                    onChange={(e) => set({ slug: e.target.value })}
                    placeholder="e.g. pro"
                  />
                </div>
                <div>
                  <Label>{t("admin.plans.link", "CTA Link")}</Label>
                  <Input
                    value={form.link}
                    onChange={(e) => set({ link: e.target.value })}
                    placeholder="/auth"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>Name (English)</Label>
                  <Input value={form.nameEng} onChange={(e) => set({ nameEng: e.target.value })} />
                </div>
                <div>
                  <Label>Nom (Français)</Label>
                  <Input value={form.nameFr} onChange={(e) => set({ nameFr: e.target.value })} />
                </div>
                <div>
                  <Label>الاسم (العربية)</Label>
                  <Input dir="rtl" value={form.nameAr} onChange={(e) => set({ nameAr: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>CTA (English)</Label>
                  <Input value={form.ctaEng ?? ""} onChange={(e) => set({ ctaEng: e.target.value })} />
                </div>
                <div>
                  <Label>CTA (Français)</Label>
                  <Input value={form.ctaFr ?? ""} onChange={(e) => set({ ctaFr: e.target.value })} />
                </div>
                <div>
                  <Label>CTA (العربية)</Label>
                  <Input dir="rtl" value={form.ctaAr ?? ""} onChange={(e) => set({ ctaAr: e.target.value })} />
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    id="isActive"
                    checked={form.isActive}
                    onCheckedChange={(v) => set({ isActive: v })}
                  />
                  <Label htmlFor="isActive">{t("admin.plans.active", "Active")}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="isPopular"
                    checked={form.isPopular}
                    onCheckedChange={(v) => set({ isPopular: v })}
                  />
                  <Label htmlFor="isPopular">{t("admin.plans.popular", "Most Popular")}</Label>
                </div>
                <div>
                  <Label>{t("admin.plans.order", "Display Order")}</Label>
                  <Input
                    type="number"
                    className="w-20 mt-1"
                    value={form.order}
                    onChange={(e) => set({ order: Number(e.target.value) })}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Pricing Tab */}
            <TabsContent value="pricing" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("admin.plans.monthlyUsd", "Monthly Price (USD)")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.monthlyPriceUsd}
                    onChange={(e) => set({ monthlyPriceUsd: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>{t("admin.plans.yearlyUsd", "Yearly Price (USD)")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.yearlyPriceUsd}
                    onChange={(e) => set({ yearlyPriceUsd: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <Label>{t("admin.plans.stripeMode", "Stripe Mode")}</Label>
                <Select value={form.stripeMode} onValueChange={(v) => set({ stripeMode: v })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="subscription">subscription</SelectItem>
                    <SelectItem value="payment">payment (one-time)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label>{t("admin.plans.stripeProduct", "Stripe Product")}</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => setCreateStripeOpen(true)}
                  >
                    <Sparkles className="w-3 h-3 me-1" />
                    {t("admin.stripe.createNew", "Create in Stripe")}
                  </Button>
                </div>
                {loadingStripe ? (
                  <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t("admin.plans.loadingStripe", "Loading Stripe products…")}
                  </div>
                ) : (
                  <Select
                    value={form.stripeProductId || "__none__"}
                    onValueChange={(v) => handleSelectProduct(v === "__none__" ? "" : v)}
                  >
                    <SelectTrigger className="mt-1 font-mono text-sm">
                      <SelectValue placeholder={t("admin.plans.selectProduct", "Select a Stripe product…")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">
                        <span className="text-muted-foreground italic">
                          {t("admin.plans.noProduct", "No product (free plan)")}
                        </span>
                      </SelectItem>
                      {stripeProducts?.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          <div className="flex flex-col">
                            <span className="font-medium">{p.name}</span>
                            <span className="text-xs text-muted-foreground font-mono">{p.id}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {/* Show selected product's prices for reference */}
                {form.stripeProductId && (() => {
                  const product = stripeProducts?.find((p) => p.id === form.stripeProductId);
                  if (!product?.prices.length) return null;
                  return (
                    <div className="mt-2 p-2 rounded bg-secondary/50 border border-border space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">
                        {t("admin.plans.productPrices", "Prices on this product:")}
                      </p>
                      {product.prices.map((price) => (
                        <div key={price.id} className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-muted-foreground">{price.id}</span>
                          <span className="text-xs">
                            {price.recurring
                              ? `${formatStripeAmount(price.unit_amount, price.currency)}/${price.recurring.interval}`
                              : `${formatStripeAmount(price.unit_amount, price.currency)} one-time`}
                            {price.nickname && ` · ${price.nickname}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
              <PriceSelect
                label={t("admin.plans.stripePriceMonthly", "Price ID (Monthly / One-time)")}
                value={form.stripePriceIdMonthly ?? ""}
                onChange={(v) => set({ stripePriceIdMonthly: v })}
                productId={form.stripeProductId}
                products={stripeProducts}
                loadingStripe={loadingStripe}
                hint={t("admin.plans.monthlyHint", "Used for monthly subscriptions and one-time payments")}
              />
              <PriceSelect
                label={t("admin.plans.stripePriceYearly", "Price ID (Yearly)")}
                value={form.stripePriceIdYearly ?? ""}
                onChange={(v) => set({ stripePriceIdYearly: v })}
                productId={form.stripeProductId}
                products={stripeProducts}
                loadingStripe={loadingStripe}
                hint={t("admin.plans.yearlyHint", "Used for yearly subscriptions (optional)")}
              />
            </TabsContent>

            {/* Features Tab */}
            <TabsContent value="features" className="space-y-3 mt-4">
              <p className="text-xs text-muted-foreground">
                {t("admin.plans.featuresHint", "Each row is one feature bullet point — fill in all 3 languages.")}
              </p>
              {form.features.map((f, i) => (
                <FeatureRow
                  key={i}
                  feature={f}
                  index={i}
                  total={form.features.length}
                  onChange={(updated) => updateFeature(i, updated)}
                  onRemove={() => removeFeature(i)}
                  onMove={(dir) => moveFeature(i, dir)}
                />
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addFeature}>
                <Plus className="w-4 h-4 me-1" />
                {t("admin.plans.addFeature", "Add Feature")}
              </Button>
            </TabsContent>
          </Tabs>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button onClick={() => onSave(form)} disabled={saving || !form.slug || !form.nameEng}>
            {saving && <Loader2 className="w-4 h-4 animate-spin me-2" />}
            {t("common.save", "Save")}
          </Button>
        </DialogFooter>
      </DialogContent>

      <CreateStripeProductDialog
        open={createStripeOpen}
        onOpenChange={setCreateStripeOpen}
        onCreated={(product) => {
          // Auto-select the newly created product and populate price IDs
          handleSelectProduct(product.id);
        }}
      />
    </Dialog>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const PlansManagement = () => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editPlan, setEditPlan] = useState<Plan | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: plans, isLoading } = useQuery<Plan[]>({
    queryKey: ["admin-plans"],
    queryFn: () => apiFetch<Plan[]>("/api/admin/plans"),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-plans"] });

  const createMutation = useMutation({
    mutationFn: (data: PlanFormData) =>
      apiFetch("/api/admin/plans", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { invalidate(); setCreateOpen(false); toast.success(t("admin.plans.created", "Plan created")); },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: PlanFormData }) =>
      apiFetch(`/api/admin/plans/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => { invalidate(); setEditPlan(null); toast.success(t("admin.plans.updated", "Plan updated")); },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, field, value }: { id: string; field: string; value: boolean }) =>
      apiFetch(`/api/admin/plans/${id}`, { method: "PATCH", body: JSON.stringify({ [field]: value }) }),
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/admin/plans/${id}`, { method: "DELETE" }),
    onSuccess: () => { invalidate(); setDeleteId(null); toast.success(t("admin.plans.deleted", "Plan deleted")); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" />
                {t("admin.plans.title", "Plans & Pricing")}
              </CardTitle>
              <CardDescription>
                {t("admin.plans.desc", "Manage subscription plans, pricing, Stripe IDs, and features")}
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4 me-1" />
              {t("admin.plans.newPlan", "New Plan")}
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-4">
              {plans?.map((plan) => (
                <div
                  key={plan.id}
                  className={`p-4 rounded-lg border bg-secondary/30 transition-opacity ${
                    plan.isActive ? "border-border" : "border-border/50 opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    {/* Left: name + badges */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {plan.slug === "vip" && <Crown className="w-4 h-4 text-yellow-400" />}
                        <h3 className="font-semibold">{plan.nameEng}</h3>
                        <Badge variant="outline" className="text-xs font-mono">{plan.slug}</Badge>
                        {plan.isPopular && (
                          <Badge className="text-xs bg-primary/20 text-primary">
                            {t("pricing.mostPopular", "Most Popular")}
                          </Badge>
                        )}
                        {!plan.isActive && (
                          <Badge variant="secondary" className="text-xs">
                            {t("admin.plans.inactive", "Inactive")}
                          </Badge>
                        )}
                      </div>

                      {/* Prices */}
                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-1">
                        <span>
                          ${plan.monthlyPriceUsd.toFixed(2)}/mo
                          {plan.yearlyPriceUsd > 0 && ` · $${plan.yearlyPriceUsd.toFixed(2)}/yr`}
                        </span>
                        <span className="font-mono text-xs">
                          {plan.stripeMode === "payment" ? "one-time" : "subscription"}
                        </span>
                      </div>

                      {/* Stripe IDs */}
                      <div className="mt-1 space-y-0.5">
                        {plan.stripeProductId && (
                          <p className="text-xs font-mono text-muted-foreground truncate max-w-xs">
                            Product: {plan.stripeProductId}
                          </p>
                        )}
                        {plan.stripePriceIdMonthly && (
                          <p className="text-xs font-mono text-muted-foreground truncate max-w-xs">
                            Monthly: {plan.stripePriceIdMonthly}
                          </p>
                        )}
                        {plan.stripePriceIdYearly && (
                          <p className="text-xs font-mono text-muted-foreground truncate max-w-xs">
                            Yearly: {plan.stripePriceIdYearly}
                          </p>
                        )}
                      </div>

                      {/* Features count */}
                      <p className="text-xs text-muted-foreground mt-2">
                        {plan.features.length} {t("admin.plans.features", "features")}
                        {" · "}{t("admin.plans.orderLabel", "order")} {plan.order}
                      </p>
                    </div>

                    {/* Right: controls */}
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{t("admin.plans.active", "Active")}</span>
                          <Switch
                            checked={plan.isActive}
                            onCheckedChange={(v) =>
                              toggleMutation.mutate({ id: plan.id, field: "isActive", value: v })
                            }
                          />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{t("admin.plans.popular", "Popular")}</span>
                          <Switch
                            checked={plan.isPopular}
                            onCheckedChange={(v) =>
                              toggleMutation.mutate({ id: plan.id, field: "isPopular", value: v })
                            }
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditPlan(plan)}
                        >
                          <Pencil className="w-3 h-3 me-1" />
                          {t("common.edit", "Edit")}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-400 hover:text-red-300"
                          onClick={() => setDeleteId(plan.id)}
                        >
                          <Trash2 className="w-3 h-3 me-1" />
                          {t("common.delete", "Delete")}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {!plans?.length && (
                <p className="text-center text-muted-foreground py-10">
                  {t("admin.plans.empty", "No plans yet")}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <PlanDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        initial={emptyPlan()}
        onSave={(data) => createMutation.mutate(data)}
        saving={createMutation.isPending}
        title={t("admin.plans.newPlan", "New Plan")}
      />

      {/* Edit Dialog */}
      {editPlan && (
        <PlanDialog
          open={!!editPlan}
          onOpenChange={(v) => { if (!v) setEditPlan(null); }}
          initial={editPlan}
          onSave={(data) => updateMutation.mutate({ id: editPlan.id, data })}
          saving={updateMutation.isPending}
          title={t("admin.plans.editPlan", "Edit Plan")}
        />
      )}

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(v) => { if (!v) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.plans.deleteConfirm", "Delete this plan?")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t("admin.plans.deleteWarning", "This will permanently delete the plan and all its features.")}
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
