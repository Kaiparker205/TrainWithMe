"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Star, Shield, Crown, Calendar, Award, MapPin, Clock,
  MessageCircle, Loader2, CheckCircle2,
} from "lucide-react";
import { CoachPaymentButton } from "@/components/subscription/CoachPaymentButton";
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
  fitnessLevel: string | null;
}
interface Portfolio { id: string; title: string; description: string | null; imageUrl: string; category: string }
interface Review    { id: string; rating: number; comment: string | null; createdAt: string }
interface Plan      { id: string; title: string; description: string | null; difficulty: string; durationWeeks: number; category: string; isFree: boolean | null; price: number | null; coachId: string }
interface Booking   { id: string; scheduledAt: string; status: string }

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

// ─── Component Helpers ──────────────────────────────────────────────────────

const PlanPrice = ({ amount, isFree }: { amount: number | null, isFree: boolean | null }) => {
  const price = usePrice(amount);
  if (isFree) return <span className="font-bold text-primary">Free</span>;
  return <span className="font-bold text-primary">{price}</span>;
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const CoachProfile = () => {
  const params   = useParams<{ id: string }>();
  const id       = params?.id ?? "";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [reviewComment, setReviewComment] = useState("");
  const [reviewRating,  setReviewRating]  = useState(5);

  const { data: coach,     isLoading } = useQuery<CoachData>   ({ queryKey: ["coach-profile",     id], queryFn: () => apiFetch(`/api/coaches/${id}`),              enabled: !!id });
  const { data: portfolio            } = useQuery<Portfolio[]>  ({ queryKey: ["coach-portfolio",    id], queryFn: () => apiFetch(`/api/coaches/${id}/portfolio`),   enabled: !!id });
  const { data: reviews              } = useQuery<Review[]>     ({ queryKey: ["coach-reviews",      id], queryFn: () => apiFetch(`/api/coaches/${id}/reviews`),     enabled: !!id });
  const { data: plans                } = useQuery<Plan[]>       ({ queryKey: ["coach-plans",        id], queryFn: () => apiFetch(`/api/coaches/${id}/plans`),       enabled: !!id });
  const { data: bookings             } = useQuery<Booking[]>    ({ queryKey: ["coach-availability", id], queryFn: () => apiFetch(`/api/coaches/${id}/availability`),enabled: !!id });

  const hourlyRateText = usePrice(coach?.hourlyRate);

  const submitReview = useMutation({
    mutationFn: () => apiFetch(`/api/coaches/${id}/reviews`, {
      method: "POST", body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach-reviews", id] });
      setReviewComment("");
      toast({ title: "Review submitted!" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const avgRating = reviews?.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "N/A";

  if (isLoading) return <div className="flex items-center justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!coach)    return <p className="text-muted-foreground text-center py-12">Coach not found.</p>;

  return (

      <div className="max-w-4xl space-y-6">
        {/* Header */}
        <Card className="bg-card border-border overflow-hidden">
          {coach.isVip && <div className="h-2 bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600" />}
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-start gap-6">
              <div className="relative">
                <Avatar className={`w-24 h-24 ${coach.isVip ? "ring-4 ring-yellow-400/50" : ""}`}>
                  <AvatarImage src={coach.avatarUrl ?? undefined} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-3xl">{coach.name?.charAt(0) ?? "C"}</AvatarFallback>
                </Avatar>
                {coach.isVerified && (
                  <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-heading font-bold">{coach.name}</h1>
                  {coach.isVip && <Badge className="bg-gradient-to-r from-yellow-400 to-amber-500 text-black"><Crown className="w-3 h-3 mr-1" />VIP</Badge>}
                  {coach.isVerified && <Badge variant="secondary" className="bg-blue-500/10 text-blue-400"><Shield className="w-3 h-3 mr-1" />Verified</Badge>}
                </div>
                <p className="text-muted-foreground mt-1">{coach.bio ?? "No bio yet"}</p>
                <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1"><Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />{avgRating} <span className="text-xs">({reviews?.length ?? 0} reviews)</span></span>
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{coach.yearsExperience ?? 0}y exp</span>
                  {coach.hourlyRate && <span>{hourlyRateText}/hr</span>}
                  {coach.location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{coach.location}</span>}
                  {coach.fitnessLevel && <Badge variant="outline" className="text-xs">{coach.fitnessLevel}</Badge>}
                </div>
                {coach.specialties?.length ? (
                  <div className="flex gap-2 mt-3 flex-wrap">{coach.specialties.map((s) => <Badge key={s} variant="outline">{s.replace("_", " ")}</Badge>)}</div>
                ) : null}
                {coach.certifications?.length ? (
                  <div className="flex gap-2 mt-2 flex-wrap">{coach.certifications.map((c) => <Badge key={c} variant="secondary"><Award className="w-3 h-3 mr-1" />{c}</Badge>)}</div>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="plans" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="plans">Plans</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
          </TabsList>

          <TabsContent value="plans" className="space-y-4">
            {plans?.length ? plans.map((p) => (
              <Card key={p.id} className="bg-card border-border">
                <CardContent className="pt-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{p.title}</h3>
                      <p className="text-sm text-muted-foreground">{p.description}</p>
                      <div className="flex gap-2 mt-2">
                        <Badge variant="outline">{p.difficulty}</Badge>
                        <Badge variant="outline">{p.durationWeeks}w</Badge>
                        <Badge variant="outline">{p.category.replace("_", " ")}</Badge>
                      </div>
                    </div>
                    <PlanPrice amount={p.price} isFree={p.isFree} />
                  </div>
                  <div className="mt-3">
                    <CoachPaymentButton coachId={p.coachId} planId={p.id} planTitle={p.title} price={p.price ?? 0} isFree={p.isFree ?? false} />
                  </div>
                </CardContent>
              </Card>
            )) : <p className="text-muted-foreground text-center py-8">No plans yet.</p>}
          </TabsContent>

          <TabsContent value="portfolio" className="space-y-4">
            {portfolio?.length ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {portfolio.map((item) => (
                  <Card key={item.id} className="bg-card border-border overflow-hidden">
                    <img src={item.imageUrl} alt={item.title} className="w-full h-48 object-cover" />
                    <CardContent className="pt-3">
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                      <Badge variant="outline" className="mt-2">{item.category}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : <p className="text-muted-foreground text-center py-8">No portfolio items yet.</p>}
          </TabsContent>

          <TabsContent value="availability" className="space-y-4">
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Calendar className="w-5 h-5" />Upcoming Availability</CardTitle></CardHeader>
              <CardContent>
                {bookings?.length ? bookings.slice(0, 10).map((b) => (
                   <div key={b.id} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                    <span className="text-sm">
                      {new Date(b.scheduledAt).toLocaleDateString()} at {new Date(b.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <Badge variant={b.status === "confirmed" ? "default" : "secondary"}>{b.status}</Badge>
                  </div>
                )) : <p className="text-muted-foreground text-sm">No upcoming sessions.</p>}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews" className="space-y-4">
            <Card className="bg-card border-border">
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} onClick={() => setReviewRating(s)}>
                      <Star className={`w-5 h-5 ${s <= reviewRating ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"}`} />
                    </button>
                  ))}
                </div>
                <Textarea placeholder="Write a review..." value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} className="bg-secondary border-border" />
                <Button onClick={() => submitReview.mutate()} disabled={submitReview.isPending} size="sm">
                  {submitReview.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <MessageCircle className="w-4 h-4 mr-1" />}Submit Review
                </Button>
              </CardContent>
            </Card>
            {reviews?.map((r) => (
              <Card key={r.id} className="bg-card border-border">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-1 mb-1">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className={`w-4 h-4 ${s <= r.rating ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"}`} />)}
                  </div>
                  <p className="text-sm">{r.comment}</p>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(r.createdAt).toLocaleDateString()}</p>
                </CardContent>
              </Card>
            ))}
            {!reviews?.length && <p className="text-muted-foreground text-center py-8">No reviews yet.</p>}
          </TabsContent>
        </Tabs>
      </div>
  );
};

export default CoachProfile;