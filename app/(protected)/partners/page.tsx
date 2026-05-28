"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Handshake, Users, MessageCircle, UserPlus, UserCheck,
  Clock, Search, Loader2, X, ArrowLeft, Heart,
} from "lucide-react";
import { AIPartnerIntelligence } from "@/components/partners/AIPartnerIntelligence";
import { TrainingPartnerChat } from "@/components/partners/TrainingPartnerChat";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Partner {
  id: string;
  status: string;
  isInitiator: boolean;
  createdAt: string;
  partner: { id: string; name: string | null; image: string | null; level: number; rank: string };
}

interface SearchUser {
  id: string; name: string | null; email: string; image: string | null;
}

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PartnersPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [activeChat, setActiveChat] = useState<Partner | null>(null);

  const { data: partners, isLoading } = useQuery<Partner[]>({
    queryKey: ["my-partners"],
    queryFn: () => apiFetch("/api/partners"),
  });

  const { data: searchResults, isLoading: searching } = useQuery<SearchUser[]>({
    queryKey: ["user-search", search],
    queryFn: () => apiFetch(`/api/users/search?q=${encodeURIComponent(search)}`),
    enabled: search.trim().length >= 3,
  });

  const sendRequest = useMutation({
    mutationFn: (userId: string) =>
      apiFetch("/api/partners", { method: "POST", body: JSON.stringify({ userId }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-partners"] });
      toast.success(t("partners.requestSent"));
    },
    onError: () => toast.error(t("partners.requestFailed")),
  });

  const respondRequest = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/api/partners/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-partners"] });
      toast.success(t("partners.done"));
    },
  });

  const removePartner = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/partners/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-partners"] });
      if (activeChat) setActiveChat(null);
      toast.success(t("partners.removed"));
    },
  });

  const accepted  = (partners ?? []).filter((p) => p.status === "ACCEPTED");
  const pending   = (partners ?? []).filter((p) => p.status === "PENDING");
  const incoming  = pending.filter((p) => !p.isInitiator);
  const outgoing  = pending.filter((p) => p.isInitiator);

  // Already have a relationship with these user IDs
  const existingIds = new Set((partners ?? []).map((p) => p.partner.id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
            <Handshake className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("nav.partners", "Partners")}</h1>
            <p className="text-muted-foreground">{t("partners.subtitle", "Train together with your partners")}</p>
          </div>
        </div>

        <AIPartnerIntelligence userData={{ level: 10, rank: "Silver" }} />

        {/* Add Partner dialog */}
        <Dialog>
          <DialogTrigger asChild>
            <Button><UserPlus className="w-4 h-4 mr-2" />{t("partners.addPartner", "Add Partner")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("partners.findPartners", "Find Training Partners")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={t("partners.searchPlaceholder", "Search by name or email...")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              {search.trim().length > 0 && search.trim().length < 3 && (
                <p className="text-xs text-muted-foreground text-center">
                  {t("partners.typeMore", "Type at least 3 characters")}
                </p>
              )}

              {searching && (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              )}

              {searchResults && searchResults.length === 0 && search.trim().length >= 3 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {t("partners.noResults", "No users found")}
                </p>
              )}

              <ScrollArea className="max-h-64">
                <div className="space-y-2">
                  {searchResults?.map((user) => {
                    const already = existingIds.has(user.id);
                    return (
                      <div key={user.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={user.image ?? ""} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {user.name?.charAt(0) ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{user.name ?? "Unknown"}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                        {already ? (
                          <Badge variant="outline" className="text-xs shrink-0">
                            <UserCheck className="w-3 h-3 mr-1" />{t("partners.added")}
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => sendRequest.mutate(user.id)}
                            disabled={sendRequest.isPending}
                          >
                            {sendRequest.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <><UserPlus className="w-3 h-3 mr-1" />{t("partners.add")}</>}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Chat view */}
      {activeChat ? (
        <Card className="bg-card border-border h-[600px] flex flex-col overflow-hidden">
          <CardHeader className="pb-2 flex flex-row items-center gap-2 border-b border-border">
            <Button variant="ghost" size="icon" onClick={() => setActiveChat(null)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarImage src={activeChat.partner.image ?? ""} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {activeChat.partner.name?.charAt(0) ?? "?"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-medium text-sm">{activeChat.partner.name}</p>
              <p className="text-xs text-muted-foreground">Lvl {activeChat.partner.level} · {activeChat.partner.rank}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive"
              onClick={() => removePartner.mutate(activeChat.id)}
              disabled={removePartner.isPending}
            >
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-hidden">
            <TrainingPartnerChat
              partnershipId={activeChat.id}
              partnerName={activeChat.partner.name}
              partnerImage={activeChat.partner.image}
            />
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="partners" className="space-y-4">
          <TabsList>
            <TabsTrigger value="partners">
              <Users className="w-4 h-4 mr-2" />{t("partners.tabPartners", "Partners")} ({accepted.length})
            </TabsTrigger>
            <TabsTrigger value="requests">
              <Clock className="w-4 h-4 mr-2" />{t("partners.tabRequests", "Requests")}
              {incoming.length > 0 && (
                <Badge className="ml-2 bg-primary text-primary-foreground h-5 w-5 p-0 flex items-center justify-center text-xs rounded-full">
                  {incoming.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Accepted partners */}
          <TabsContent value="partners">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : accepted.length === 0 ? (
              <Card className="bg-card border-border">
                <CardContent className="py-16 text-center text-muted-foreground">
                  <Handshake className="w-14 h-14 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">{t("partners.noPartners", "No training partners yet")}</p>
                  <p className="text-sm mt-1">{t("partners.noPartnersHint", "Search for users above to send a partner request.")}</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {accepted.map((p) => (
                  <Card key={p.id} className="bg-card border-border card-hover">
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-3">
                        <Link href={`/users/${p.partner.id}`}>
                          <Avatar className="h-12 w-12 cursor-pointer hover:ring-2 hover:ring-primary transition-all">
                            <AvatarImage src={p.partner.image ?? ""} />
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {p.partner.name?.charAt(0) ?? "?"}
                            </AvatarFallback>
                          </Avatar>
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link href={`/users/${p.partner.id}`}>
                            <p className="font-medium truncate hover:text-primary transition-colors">{p.partner.name ?? t("partners.partner")}</p>
                          </Link>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="outline" className="text-xs">Lvl {p.partner.level}</Badge>
                            <span className="text-xs text-muted-foreground">{p.partner.rank}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <Button
                          className="flex-1"
                          size="sm"
                          onClick={() => setActiveChat(p)}
                        >
                          <MessageCircle className="w-3.5 h-3.5 mr-1.5" />{t("partners.chat", "Chat")}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removePartner.mutate(p.id)}
                          disabled={removePartner.isPending}
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Requests */}
          <TabsContent value="requests" className="space-y-4">
            {/* Incoming */}
            {incoming.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  {t("partners.incoming", "Incoming Requests")} ({incoming.length})
                </h3>
                <div className="space-y-2">
                  {incoming.map((p) => (
                    <Card key={p.id} className="bg-card border-border">
                      <CardContent className="py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={p.partner.image ?? ""} />
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {p.partner.name?.charAt(0) ?? "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{p.partner.name ?? "User"}</p>
                            <p className="text-xs text-muted-foreground">
                              {t("partners.wantsToTrain", "wants to train with you")}
                            </p>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <Button
                              size="sm"
                              onClick={() => respondRequest.mutate({ id: p.id, status: "ACCEPTED" })}
                              disabled={respondRequest.isPending}
                            >
                              <UserCheck className="w-3.5 h-3.5 mr-1" />{t("partners.accept", "Accept")}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removePartner.mutate(p.id)}
                              disabled={removePartner.isPending}
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Outgoing */}
            {outgoing.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  {t("partners.outgoing", "Sent Requests")} ({outgoing.length})
                </h3>
                <div className="space-y-2">
                  {outgoing.map((p) => (
                    <Card key={p.id} className="bg-card border-border">
                      <CardContent className="py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={p.partner.image ?? ""} />
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {p.partner.name?.charAt(0) ?? "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{p.partner.name ?? "User"}</p>
                            <Badge variant="outline" className="text-xs mt-0.5">
                              <Clock className="w-3 h-3 mr-1" />{t("partners.pending", "Pending")}
                            </Badge>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive hover:text-destructive shrink-0"
                            onClick={() => removePartner.mutate(p.id)}
                            disabled={removePartner.isPending}
                          >
                            {t("partners.cancel", "Cancel")}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {incoming.length === 0 && outgoing.length === 0 && (
              <Card className="bg-card border-border">
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>{t("partners.noRequests", "No pending requests")}</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
