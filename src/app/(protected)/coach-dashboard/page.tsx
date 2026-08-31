"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Star, Shield, Crown, Calendar, Award, MapPin, Clock,
  MessageCircle, Loader2, CheckCircle2, UserPlus, Sparkles, Users, Search,
  Plus, Trash2, Pencil,
} from "lucide-react";
import { CoachPaymentButton } from "@/components/subscription/CoachPaymentButton";
import { useTranslation } from "react-i18next";
import { useDebounce } from "@/hooks/useDebounce";
import Link from "next/link";
import { usePrice } from "@/hooks/usePrice";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CoachData {
  id: string;
  userId: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isVip: boolean | null;
  isVerified: boolean | null;
  yearsExperience: number | null;
  hourlyRate: number | string | null;
  location: string | null;
  specialties: string[] | null;
  certifications: string[] | null;
}
interface Portfolio { id: string; title: string; description: string | null; imageUrl: string | null; category: string | null }
interface Review    { id: string; rating: number; comment: string | null; createdAt: string }
interface Booking   { id: string; scheduledAt: string; status: string; duration: number; notes: string | null; user?: { id: string; name: string | null; email: string | null; image: string | null } }
interface CoachClientData { id: string; coachClientId: string; name: string; email: string; avatarUrl: string | null; fitnessLevel: string | null; status: string; joinedAt: string; planTitle: string | null; nutritionPlanTitle: string | null; }
interface UserSearchResult { id: string; name: string | null; email: string | null; image: string | null; }

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const e = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(e.error ?? res.statusText);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const CoachDashboard = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [reviewComment, setReviewComment] = useState("");
  const [reviewRating,  setReviewRating]  = useState(5);
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [clientSearch,  setClientSearch]  = useState("");
  const [selectedUser,  setSelectedUser]  = useState<UserSearchResult | null>(null);
  const debouncedSearch = useDebounce(clientSearch, 400);

  // Portfolio dialog state
  const [portfolioOpen,  setPortfolioOpen]  = useState(false);
  const [editPortfolio,  setEditPortfolio]  = useState<Portfolio | null>(null);
  const [pfTitle,        setPfTitle]        = useState("");
  const [pfDesc,         setPfDesc]         = useState("");
  const [pfImageUrl,     setPfImageUrl]     = useState("");
  const [pfCategory,     setPfCategory]     = useState("");
  const [pfFile,         setPfFile]         = useState<File | null>(null);
  const [pfUploading,    setPfUploading]    = useState(false);

  // Availability dialog state
  const [sessionOpen,    setSessionOpen]    = useState(false);
  const [editSession,    setEditSession]    = useState<Booking | null>(null);
  const [sessClientId,   setSessClientId]   = useState("");
  const [sessAt,         setSessAt]         = useState("");
  const [sessDuration,   setSessDuration]   = useState("60");
  const [sessNotes,      setSessNotes]      = useState("");

  const { data: myProfile, isLoading: profileLoading } = useQuery<CoachData>({
    queryKey: ["my-profile"],
    queryFn: () => apiFetch<CoachData>("/api/profile")
  });

  const coachId = myProfile?.userId;
  const isCoach = myProfile?.id && (myProfile as any).isCoach;

  const { data: coach, isLoading: coachLoading } = useQuery<CoachData>({
    queryKey: ["coach-profile", coachId],
    queryFn: () => apiFetch<CoachData>(`/api/coaches/${coachId}`),
    enabled: !!coachId && !!isCoach
  });

  const { data: portfolio } = useQuery<Portfolio[]>({
    queryKey: ["coach-portfolio", coachId],
    queryFn: () => apiFetch<Portfolio[]>(`/api/coach/portfolio`),
    enabled: !!coachId && !!isCoach
  });

  const { data: reviews } = useQuery<Review[]>({
    queryKey: ["coach-reviews", coachId],
    queryFn: () => apiFetch<Review[]>(`/api/coaches/${coachId}/reviews`),
    enabled: !!coachId && !!isCoach
  });

  const { data: clients } = useQuery<CoachClientData[]>({
    queryKey: ["coach-clients", coachId],
    queryFn: () => apiFetch<CoachClientData[]>(`/api/coaches/${coachId}/clients`),
    enabled: !!coachId && !!isCoach
  });

  const { data: bookings } = useQuery<Booking[]>({
    queryKey: ["coach-availability", coachId],
    queryFn: () => apiFetch<Booking[]>(`/api/coach/availability`),
    enabled: !!coachId && !!isCoach
  });

  // Must be called before any early returns
  const hourlyRateFormatted = usePrice(
    (coach?.hourlyRate ?? myProfile?.hourlyRate) ?? null
  );

  const submitReview = useMutation({
    mutationFn: () => apiFetch(`/api/coaches/${coachId}/reviews`, {
      method: "POST", body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-reviews", coachId] });
      setReviewComment("");
      toast.success(t("coachDash.reviewSubmitted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: userSearchResults, isFetching: searchFetching } = useQuery<UserSearchResult[]>({
    queryKey: ["user-search", debouncedSearch],
    queryFn: () => apiFetch<UserSearchResult[]>(`/api/users/search?q=${encodeURIComponent(debouncedSearch)}`),
    enabled: debouncedSearch.length >= 3,
  });

  const addClient = useMutation({
    mutationFn: (clientId: string) =>
      apiFetch("/api/coach/clients", { method: "POST", body: JSON.stringify({ clientId }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-clients", coachId] });
      toast.success(t("coachDash.clientAdded"));
      setAddClientOpen(false);
      setClientSearch("");
      setSelectedUser(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Portfolio mutations ──────────────────────────────────────────────────────
  const savePortfolio = useMutation({
    mutationFn: (data: { title: string; description: string; imageUrl: string; category: string }) =>
      editPortfolio
        ? apiFetch(`/api/coach/portfolio/${editPortfolio.id}`, { method: "PATCH", body: JSON.stringify(data) })
        : apiFetch("/api/coach/portfolio", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-portfolio", coachId] });
      toast.success(editPortfolio ? t("coachDash.portfolioUpdated") : t("coachDash.portfolioAdded"));
      setPortfolioOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deletePortfolioItem = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/coach/portfolio/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-portfolio", coachId] });
      toast.success(t("coachDash.portfolioRemoved"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openPortfolioDialog = (item?: Portfolio) => {
    setEditPortfolio(item ?? null);
    setPfTitle(item?.title ?? "");
    setPfDesc(item?.description ?? "");
    setPfImageUrl(item?.imageUrl ?? "");
    setPfCategory(item?.category ?? "");
    setPfFile(null);
    setPortfolioOpen(true);
  };

  const handlePortfolioSave = async () => {
    let imageUrl = pfImageUrl;
    if (pfFile) {
      setPfUploading(true);
      try {
        const fd = new FormData();
        fd.append("file", pfFile);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        imageUrl = data.url;
      } catch (e: any) {
        toast.error(e.message ?? t("myCoach.uploadFailed"));
        setPfUploading(false);
        return;
      } finally {
        setPfUploading(false);
      }
    }
    savePortfolio.mutate({ title: pfTitle, description: pfDesc, imageUrl, category: pfCategory });
  };

  // ── Availability mutations ───────────────────────────────────────────────────
  const saveSession = useMutation({
    mutationFn: (data: { clientId?: string; scheduledAt: string; duration: number; notes: string }) =>
      editSession
        ? apiFetch(`/api/coach/availability/${editSession.id}`, { method: "PATCH", body: JSON.stringify(data) })
        : apiFetch("/api/coach/availability", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-availability", coachId] });
      toast.success(editSession ? t("coachDash.sessionUpdated") : t("coachDash.sessionScheduled"));
      setSessionOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateSessionStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/api/coach/availability/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coach-availability", coachId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteSession = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/coach/availability/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-availability", coachId] });
      toast.success(t("coachDash.sessionDeleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openSessionDialog = (session?: Booking) => {
    setEditSession(session ?? null);
    setSessClientId(session?.user?.id ?? "");
    setSessAt(session?.scheduledAt ? new Date(session.scheduledAt).toISOString().slice(0, 16) : "");
    setSessDuration(String(session?.duration ?? 60));
    setSessNotes(session?.notes ?? "");
    setSessionOpen(true);
  };

  const avgRating = reviews?.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "N/A";

  if (profileLoading || (isCoach && coachLoading)) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">{t("common.loading")}</p>
      </div>
    );
  }

  if (!isCoach) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <Card className="bg-card border-border shadow-premium overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-primary via-accent to-primary" />
          <CardContent className="pt-10 text-center space-y-6">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-10 h-10 text-primary" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-heading font-bold">{t("coachDash.becomeCoachTitle")}</h1>
              <p className="text-muted-foreground text-lg italic max-w-md mx-auto">
                {t("coachDash.becomeCoachDesc")}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6">
              <div className="p-4 rounded-lg bg-secondary/30 border border-border flex flex-col items-center gap-2">
                <Crown className="w-6 h-6 text-yellow-500" />
                <span className="font-semibold">{t("coachDash.feature1")}</span>
              </div>
              <div className="p-4 rounded-lg bg-secondary/30 border border-border flex flex-col items-center gap-2">
                <Users className="w-6 h-6 text-primary" />
                <span className="font-semibold">{t("coachDash.feature2")}</span>
              </div>
            </div>
            <Link href="/profile" className="block">
              <Button size="lg" className="w-full sm:w-auto px-10 shadow-premium hover:shadow-premium-hover transition-all">
                <UserPlus className="w-5 h-4 mr-2" />
                {t("coachDash.registerNow")}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeCoach = coach || myProfile;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <Card className="bg-card border-border shadow-premium overflow-hidden border-t-4 border-t-primary">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative">
              <Avatar className={`w-32 h-32 border-4 border-background shadow-xl ${activeCoach?.isVip ? "ring-4 ring-yellow-400/50" : ""}`}>
                <AvatarImage src={activeCoach?.avatarUrl ?? undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground text-4xl">{activeCoach?.name?.charAt(0) ?? "C"}</AvatarFallback>
              </Avatar>
              {activeCoach?.isVerified && (
                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-2 border-2 border-background">
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                <h1 className="text-3xl font-heading font-bold">{activeCoach?.name}</h1>
                {activeCoach?.isVip && <Badge className="bg-gradient-to-r from-yellow-400 to-amber-500 text-black px-2"><Crown className="w-3 h-3 mr-1" />VIP</Badge>}
                {activeCoach?.isVerified && <Badge variant="secondary" className="bg-blue-500/10 text-blue-400 px-2"><Shield className="w-3 h-3 mr-1" />{t("coachDash.verifiedCoach")}</Badge>}
              </div>
              <p className="text-muted-foreground text-lg">{activeCoach?.bio ?? t("coachDash.noBioSelf")}</p>
              <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap justify-center sm:justify-start">
                <span className="flex items-center gap-1 bg-secondary/50 px-3 py-1 rounded-full"><Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />{avgRating}</span>
                <span className="flex items-center gap-1 bg-secondary/50 px-3 py-1 rounded-full"><Clock className="w-4 h-4" />{t("myCoach.expYears", { y: activeCoach?.yearsExperience ?? 0 })}</span>
                {activeCoach?.hourlyRate && hourlyRateFormatted && <span className="bg-secondary/50 px-3 py-1 rounded-full font-bold text-primary">{hourlyRateFormatted}{t("coaches.perHour")}</span>}
                {activeCoach?.location && <span className="flex items-center gap-1 bg-secondary/50 px-3 py-1 rounded-full"><MapPin className="w-4 h-4" />{activeCoach?.location}</span>}
              </div>
            </div>
            <div className="flex flex-col gap-2 w-full sm:w-auto">
              <Link href="/profile" className="w-full">
                <Button variant="outline" className="w-full"><Award className="w-4 h-4 mr-2" />{t("coachDash.editProfile")}</Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dashboard Tabs */}
      <Tabs defaultValue="clients" className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-12 bg-secondary/50 rounded-xl p-1">
          <TabsTrigger value="clients" className="rounded-lg">{t("coachDash.clientsTab")}</TabsTrigger>
          <TabsTrigger value="portfolio" className="rounded-lg">{t("coachDash.portfolioTab")}</TabsTrigger>
          <TabsTrigger value="availability" className="rounded-lg">{t("coachDash.availabilityTab")}</TabsTrigger>
          <TabsTrigger value="reviews" className="rounded-lg">{t("coachDash.reviewsTab")}</TabsTrigger>
        </TabsList>

        {/* ── Clients ── */}
        <TabsContent value="clients" className="mt-6 space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => { setAddClientOpen(true); setClientSearch(""); setSelectedUser(null); }}>
              <UserPlus className="w-4 h-4 mr-2" />
              {t("coachDash.addClient")}
            </Button>
          </div>

          <Dialog open={addClientOpen} onOpenChange={setAddClientOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t("coachDash.addClient")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder={t("coachDash.searchClientPlaceholder")}
                    value={clientSearch}
                    onChange={(e) => { setClientSearch(e.target.value); setSelectedUser(null); }}
                    className="pl-9"
                    autoFocus
                  />
                </div>

                {searchFetching && (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  </div>
                )}

                {!searchFetching && userSearchResults && userSearchResults.length > 0 && (
                  <div className="border border-border rounded-lg divide-y divide-border max-h-52 overflow-y-auto">
                    {userSearchResults.map((u) => (
                      <button
                        key={u.id}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-secondary/50 transition-colors ${selectedUser?.id === u.id ? "bg-primary/10" : ""}`}
                        onClick={() => setSelectedUser(u)}
                      >
                        <Avatar className="w-8 h-8 shrink-0">
                          <AvatarImage src={u.image ?? undefined} />
                          <AvatarFallback className="text-xs">{u.name?.charAt(0) ?? "?"}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{u.name ?? "—"}</p>
                          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                        </div>
                        {selectedUser?.id === u.id && <CheckCircle2 className="w-4 h-4 text-primary ml-auto shrink-0" />}
                      </button>
                    ))}
                  </div>
                )}

                {!searchFetching && debouncedSearch.length >= 3 && userSearchResults?.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-3">{t("coachDash.noUsersFound")}</p>
                )}

                {debouncedSearch.length > 0 && debouncedSearch.length < 3 && (
                  <p className="text-xs text-muted-foreground text-center">{t("coachDash.typeToSearch")}</p>
                )}

                <Button
                  className="w-full"
                  disabled={!selectedUser || addClient.isPending}
                  onClick={() => selectedUser && addClient.mutate(selectedUser.id)}
                >
                  {addClient.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UserPlus className="w-4 h-4 mr-2" />}
                  {selectedUser
                    ? t("coachDash.addClientName", { name: selectedUser.name ?? selectedUser.email })
                    : t("coachDash.selectUserFirst")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {clients?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {clients.map((c) => (
                <Link key={c.id} href={`/coach-dashboard/client/${c.id}`}>
                  <Card className="bg-card border-border hover:shadow-lg transition-all card-hover group cursor-pointer h-full">
                    <CardContent className="p-4 flex items-center gap-4">
                      <Avatar className="w-14 h-14 border-2 border-primary/20">
                        <AvatarImage src={c.avatarUrl || undefined} />
                        <AvatarFallback className="bg-secondary text-primary font-bold">
                          {c.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between items-center">
                          <h3 className="font-bold group-hover:text-primary transition-colors">{c.name}</h3>
                          <Badge variant={c.status === "ACTIVE" ? "default" : "secondary"} className="text-[10px]">
                            {t(`coachDash.status.${c.status}`)}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">{c.email}</p>
                        <div className="flex gap-2 text-xs mt-1">
                          {c.planTitle && <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-sm line-clamp-1">🏋️ {c.planTitle}</span>}
                          {c.nutritionPlanTitle && <span className="bg-green-500/10 text-green-500 px-2 py-0.5 rounded-sm line-clamp-1">🥗 {c.nutritionPlanTitle}</span>}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 border-2 border-dashed border-border rounded-xl">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground">{t("coachDash.noClients")}</p>
            </div>
          )}
        </TabsContent>

        {/* ── Portfolio ── */}
        <TabsContent value="portfolio" className="mt-6 space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => openPortfolioDialog()}>
              <Plus className="w-4 h-4 mr-2" />
              {t("coachDash.addPortfolioBtn")}
            </Button>
          </div>

          <Dialog open={portfolioOpen} onOpenChange={setPortfolioOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{editPortfolio ? t("coachDash.editPortfolioDialog") : t("coachDash.addPortfolioDialog")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm font-medium">{t("coachDash.portfolioTitleLabel")} *</label>
                  <Input value={pfTitle} onChange={e => setPfTitle(e.target.value)} placeholder={t("coachDash.portfolioTitlePlaceholder")} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium">{t("coachDash.portfolioDescLabel")}</label>
                  <Textarea value={pfDesc} onChange={e => setPfDesc(e.target.value)} placeholder={t("coachDash.portfolioDescPlaceholder")} className="mt-1" rows={3} />
                </div>
                <div>
                  <label className="text-sm font-medium">{t("coachDash.portfolioPhotoLabel")}</label>
                  <div className="mt-1 space-y-2">
                    <Input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="cursor-pointer"
                      onChange={e => {
                        const f = e.target.files?.[0] ?? null;
                        setPfFile(f);
                        if (f) setPfImageUrl(URL.createObjectURL(f));
                      }}
                    />
                    {pfImageUrl && (
                      <img src={pfImageUrl} alt="preview" className="w-full h-32 object-cover rounded-md border border-border" />
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">{t("coachDash.portfolioCategoryLabel")}</label>
                  <Input value={pfCategory} onChange={e => setPfCategory(e.target.value)} placeholder={t("coachDash.portfolioCategoryPlaceholder")} className="mt-1" />
                </div>
                <Button
                  className="w-full"
                  disabled={!pfTitle || savePortfolio.isPending || pfUploading}
                  onClick={handlePortfolioSave}
                >
                  {(savePortfolio.isPending || pfUploading) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editPortfolio ? t("coachDash.saveChanges") : t("coachDash.addToPortfolio")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {portfolio?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {portfolio.map((item) => (
                <Card key={item.id} className="bg-card border-border overflow-hidden shadow-premium">
                  {item.imageUrl && (
                    <div className="aspect-video overflow-hidden">
                      <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                    </div>
                  )}
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="text-lg font-bold">{item.title}</h3>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openPortfolioDialog(item)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deletePortfolioItem.mutate(item.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                    {item.description && <p className="text-sm text-muted-foreground mt-1">{item.description}</p>}
                    {item.category && <Badge variant="outline" className="mt-3 bg-primary/5">{item.category}</Badge>}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 border-2 border-dashed border-border rounded-xl">
              <Sparkles className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground">{t("coachDash.noPortfolio")}</p>
            </div>
          )}
        </TabsContent>

        {/* ── Sessions ── */}
        <TabsContent value="availability" className="mt-6 space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => openSessionDialog()}>
              <Plus className="w-4 h-4 mr-2" />
              {t("coachDash.scheduleSessionBtn")}
            </Button>
          </div>

          <Dialog open={sessionOpen} onOpenChange={setSessionOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{editSession ? t("coachDash.editSessionDialog") : t("coachDash.scheduleSessionDialog")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm font-medium">{t("coachDash.sessionClientLabel")}</label>
                  <select
                    className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={sessClientId}
                    onChange={e => setSessClientId(e.target.value)}
                  >
                    <option value="">{t("coachDash.noSpecificClient")}</option>
                    {clients?.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">{t("coachDash.sessionDateLabel")} *</label>
                  <Input type="datetime-local" value={sessAt} onChange={e => setSessAt(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium">{t("coachDash.sessionDurationLabel")}</label>
                  <Input type="number" value={sessDuration} onChange={e => setSessDuration(e.target.value)} min={15} step={15} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium">{t("coachDash.sessionNotesLabel")}</label>
                  <Textarea value={sessNotes} onChange={e => setSessNotes(e.target.value)} placeholder={t("coachDash.sessionNotesPlaceholder")} rows={3} className="mt-1" />
                </div>
                <Button
                  className="w-full"
                  disabled={!sessAt || saveSession.isPending}
                  onClick={() => saveSession.mutate({
                    clientId: sessClientId || undefined,
                    scheduledAt: sessAt,
                    duration: Number(sessDuration) || 60,
                    notes: sessNotes,
                  })}
                >
                  {saveSession.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editSession ? t("coachDash.saveChanges") : t("coachDash.scheduleBtn")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Card className="bg-card border-border shadow-premium">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-xl flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                {t("coachDash.upcomingAvailability")}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {bookings?.length ? bookings.map((b) => (
                <div key={b.id} className="flex justify-between items-start py-4 border-b border-border last:border-0 hover:bg-secondary/20 px-2 rounded-lg transition-colors gap-3">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-semibold truncate">{b.user?.name ?? t("coachDash.sessionFallback")}</span>
                    {b.user?.email && <span className="text-xs text-muted-foreground truncate">{b.user.email}</span>}
                    <span className="text-sm text-muted-foreground">
                      {new Date(b.scheduledAt).toLocaleDateString()} at {new Date(b.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      {b.duration ? ` · ${b.duration} min` : ""}
                    </span>
                    {b.notes && <span className="text-xs text-muted-foreground italic truncate">{b.notes}</span>}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      className="text-xs rounded border border-input bg-background px-2 py-1 cursor-pointer"
                      value={b.status}
                      onChange={e => updateSessionStatus.mutate({ id: b.id, status: e.target.value })}
                    >
                      <option value="PENDING">{t("coachDash.status.PENDING")}</option>
                      <option value="CONFIRMED">{t("coachDash.status.CONFIRMED")}</option>
                      <option value="CANCELLED">{t("coachDash.status.CANCELLED")}</option>
                    </select>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openSessionDialog(b)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteSession.mutate(b.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              )) : (
                <div className="text-center py-10 space-y-3">
                  <Clock className="w-10 h-10 mx-auto text-muted-foreground/20" />
                  <p className="text-muted-foreground">{t("coachDash.noSessions")}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Reviews ── */}
        <TabsContent value="reviews" className="mt-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews?.map((r) => (
              <Card key={r.id} className="bg-card border-border shadow-premium border-l-4 border-l-yellow-400">
                <CardContent className="pt-6 space-y-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className={`w-5 h-5 ${s <= r.rating ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground/30"}`} />)}
                  </div>
                  <p className="text-md italic text-foreground/90">&ldquo;{r.comment}&rdquo;</p>
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}</span>
                    <Badge variant="secondary" className="text-[10px]">{t("coachDash.athlete")}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {!reviews?.length && (
            <div className="text-center py-20 border-2 border-dashed border-border rounded-xl">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground">{t("coachDash.noReviews")}</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CoachDashboard;
