"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { VipBadge, VerifiedBadge } from "@/components/profile/VipBadge";
import { Star, MessageCircle, Calendar, Crown, Lock, Search, Filter, User, Trophy, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";

import { useCoaches, type Coach } from "@/hooks/useCoaches";
import { usePrice } from "@/hooks/usePrice";

function CoachPrice({ hourlyRate }: { hourlyRate: number | string | null }) {
  const { t } = useTranslation();
  const formatted = usePrice(hourlyRate ?? 0);
  return <span className="text-lg font-bold text-primary">{formatted}{t("coaches.perHour")}</span>;
}

function useSportCodes() {
  return useQuery<{ id: number; englishDescription: string; arabicDescription: string; frenchDescription: string; type: string }[]>({
    queryKey: ["sport-codes"],
    queryFn: async () => {
      const res = await fetch("/api/codes?parentType=SPORT&exploitable=true");
      if (!res.ok) throw new Error("Failed to fetch sport codes");
      return res.json();
    },
  });
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const Coaches = () => {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const debouncedSearch = useDebounce(search, 500);

  const { data: coaches, isLoading } = useCoaches(debouncedSearch, specialty);
  const { data: sportCodes } = useSportCodes();
  const { isPro, checkoutPro } = useSubscription();
  const { data: profile } = useProfile();
  const isVip = profile?.isVip ?? false;

  const getCodeLabel = (code: { englishDescription: string; arabicDescription: string; frenchDescription: string }) => {
    if (i18n.language === "ar") return code.arabicDescription;
    if (i18n.language === "fr") return code.frenchDescription;
    return code.englishDescription;
  };

  const getSpecialtyLabel = (type: string) => {
    const code = sportCodes?.find((c) => c.type === type);
    return code ? getCodeLabel(code) : type.replace(/_/g, " ");
  };

  const handleBookClick = async (e: React.MouseEvent, coachUserId: string) => {
    if (!isPro) {
      e.preventDefault();
      e.stopPropagation();
      toast.error(t("coaches.bookingRequiresPro"));
      try { await checkoutPro(); } catch { /* ignore */ }
    }
  };

  const handleMessageClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isVip) {
      toast.error(t("coaches.messagingRequiresVip"));
    }
  };

  return (
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold">{t("coaches.title")}</h1>
            <p className="text-muted-foreground mt-1">
              {t("coaches.subtitle")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={t("coaches.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-card border-border"
              />
            </div>
            <Select value={specialty} onValueChange={setSpecialty}>
              <SelectTrigger className="w-full sm:w-48 bg-card border-border">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <SelectValue placeholder={t("coaches.filterBySpecialty")} />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("coaches.allSpecialties")}</SelectItem>
                {sportCodes?.map((code) => (
                  <SelectItem key={code.id} value={code.type}>
                    {getCodeLabel(code)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="bg-card border-border animate-pulse">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-full bg-muted" />
                    <div className="flex-1">
                      <div className="h-5 bg-muted rounded w-3/4 mb-2" />
                      <div className="h-4 bg-muted rounded w-1/2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : coaches && coaches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coaches.map((coach) => (
              <Link key={coach.id} href={`/coach/${coach.userId}`}>
                <Card
                  className={`bg-card border-border card-hover ${
                    coach.isVip ? "ring-2 ring-yellow-400/20" : ""
                  }`}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="relative">
                        <Avatar
                          className={`w-16 h-16 ${coach.isVip ? "ring-2 ring-yellow-400/30" : ""}`}
                        >
                          <AvatarImage src={coach.avatarUrl ?? undefined} />
                          <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                            {coach.name?.charAt(0) ?? "C"}
                          </AvatarFallback>
                        </Avatar>
                        {coach.isVerified && (
                          <div className="absolute -bottom-1 -right-1">
                            <VerifiedBadge />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-heading font-semibold text-lg">
                            {coach.name ?? "Coach"}
                          </h3>
                          {coach.isVip && <VipBadge />}
                        </div>
                        <div className="flex items-center gap-1 text-yellow-500 mt-1">
                          <Star className="w-4 h-4 fill-current" />
                          <span className="text-sm">
                            {Number(coach.rating ?? 0).toFixed(1)} ({coach.totalReviews ?? 0} {t("coaches.reviews")})
                          </span>
                        </div>
                      </div>
                    </div>

                    {coach.bio && (
                      <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                        {coach.bio}
                      </p>
                    )}

                    {coach.specialties && coach.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {coach.specialties.slice(0, 3).map((s) => (
                          <Badge key={s} variant="secondary" className="text-xs">
                            {getSpecialtyLabel(s)}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col gap-2 mb-4 text-xs text-muted-foreground">
                      {coach.fitnessLevel && (
                        <div className="flex items-center gap-1.5">
                          <Trophy className="w-3.5 h-3.5 text-primary/70" />
                          <span>{coach.fitnessLevel}</span>
                        </div>
                      )}
                      {(Number(coach.yearsExperience) > 0 || coach.yearsExperience === 0) && (
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-primary/70" />
                          <span>{coach.yearsExperience} {coach.yearsExperience === 1 ? t("coaches.yearExp") : t("coaches.yearsExp")}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-3 pt-4 border-t border-border">
                      <div className="flex items-center justify-between">
                        <CoachPrice hourlyRate={coach.hourlyRate} />
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleMessageClick}
                            title={isVip ? "Message coach" : "VIP required"}
                            className={!isVip ? "opacity-60" : ""}
                          >
                            {isVip ? (
                              <MessageCircle className="w-4 h-4" />
                            ) : (
                              <Lock className="w-4 h-4 text-yellow-400" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            className={`${
                              isPro
                                ? "bg-primary hover:bg-primary/90"
                                : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/30"
                            }`}
                            onClick={(e) => handleBookClick(e, coach.userId)}
                            title={isPro ? "Book coach" : "Pro required"}
                          >
                            {isPro ? (
                              <><Calendar className="w-4 h-4 mr-1" />{t("coaches.book")}</>
                            ) : (
                              <><Crown className="w-3 h-3 mr-1" />{t("coaches.book")}</>
                            )}
                          </Button>
                        </div>
                      </div>
                      
                      <Button variant="secondary" className="w-full gap-2 border border-border/50">
                        <User className="w-4 h-4" />
                        {t("coaches.viewProfile")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="bg-card border-border">
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">{t("coaches.noCoaches")}</p>
            </CardContent>
          </Card>
        )}
      </div>
  );
};

export default Coaches;
