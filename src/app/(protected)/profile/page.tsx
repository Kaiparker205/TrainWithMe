"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCodeOptions } from "@/hooks/useCodeOptions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { VipBadge, VerifiedBadge } from "@/components/profile/VipBadge";
import CreateGuildFromProfile from "@/components/profile/CreateGuildFromProfile";
import AvatarCustomizer from "@/components/avatar/AvatarCustomizer";
import {
  Loader2, Save, Crown, Shield, Users, Phone, Mail, Lock,
  CheckCircle2, Eye, EyeOff, MapPin, Tag, X, UserCircle, Sparkles,
} from "lucide-react";
import { AIProfileBio } from "@/components/profile/AIProfileBio";
import { AIPhysioAnalysis } from "@/components/profile/AIPhysioAnalysis";
import { useTranslation } from "react-i18next";
import { sendOTP, verifyOTP } from "@/actions/auth";
import { useSubscription } from "@/hooks/useSubscription";

// ─── Types ────────────────────────────────────────────────────────────────────

type FitnessLevel = "beginner" | "intermediate" | "advanced" | "professional";

interface Profile {
  id: string;
  userId: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  location: string | null;
  fitnessLevel: FitnessLevel | null;
  yearsExperience: number | null;
  isCoach: boolean | null;
  hourlyRate: number | string | null;
  isVip: boolean | null;
  isVerified: boolean | null;
  specialties: string[] | null;
  emailVerified?: string | null;
  phoneNumber?: string | null;
  phoneVerified?: boolean;
  email?: string | null;
}

interface ProfileUpdate {
  name: string;
  bio: string;
  location: string;
  fitnessLevel: FitnessLevel;
  yearsExperience: number;
  isCoach: boolean;
  hourlyRate: number | null;
  specialties: string[];
}

interface SecurityInfo {
  email: string;
  emailVerified: string | null;
  phoneNumber: string | null;
  phoneVerified: boolean;
  hasPassword: boolean;
  providers: string[];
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

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useProfile() {
  return useQuery<Profile>({
    queryKey: ["profile"],
    queryFn: () => apiFetch<Profile>("/api/profile"),
  });
}

function useSecurity() {
  return useQuery<SecurityInfo>({
    queryKey: ["security"],
    queryFn: () => apiFetch<SecurityInfo>("/api/profile/security"),
  });
}

function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ProfileUpdate) =>
      apiFetch<Profile>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

// ─── Specialties tag input ────────────────────────────────────────────────────

function SpecialtiesInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const add = () => {
    const tag = input.trim();
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setInput("");
  };

  const remove = (tag: string) => onChange(value.filter((v) => v !== tag));

  return (
    <div
      className="flex flex-wrap gap-1.5 min-h-10 p-2 rounded-md bg-secondary border border-border cursor-text"
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/15 text-primary text-xs font-medium"
        >
          {tag}
          <button type="button" onClick={() => remove(tag)} className="hover:text-destructive">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
          if (e.key === "Backspace" && !input && value.length) remove(value[value.length - 1]);
        }}
        placeholder={value.length === 0 ? t("profile.specialtiesPlaceholder", "Type and press Enter…") : ""}
        className="flex-1 min-w-24 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}

// ─── Google verified badge ────────────────────────────────────────────────────

function GoogleVerifiedBadge() {
  return (
    <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 flex items-center gap-1.5">
      <svg viewBox="0 0 24 24" className="w-3 h-3">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
      Verified via Google
    </Badge>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const Profile = () => {
  const { t } = useTranslation();
  const { data: profile, isLoading } = useProfile();
  const { options: fitnessLevelOptions } = useCodeOptions("FITNESS_LEVEL");
  const { data: security, refetch: refetchSecurity } = useSecurity();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();
  const { isPro } = useSubscription();

  const isGoogleUser = security?.providers?.includes("google") ?? false;

  const [formData, setFormData] = useState<ProfileUpdate | null>(null);

  // ── Phone verification state ──
  const [phone, setPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [showPhoneOtp, setShowPhoneOtp] = useState(false);
  const [phoneLoading, setPhoneLoading] = useState(false);

  // ── Email verification state ──
  const [emailVerifyLoading, setEmailVerifyLoading] = useState(false);

  // ── Change password state ──
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const handleSendPhoneOtp = async () => {
    if (!phone || phone.length < 8) {
      toast({ title: t("auth.phoneInvalid", "Invalid phone number"), variant: "destructive" });
      return;
    }
    setPhoneLoading(true);
    const res = await sendOTP(phone);
    setPhoneLoading(false);
    if (res.error) {
      toast({ title: t("auth.errorTitle", "Error"), description: res.error, variant: "destructive" });
    } else {
      setShowPhoneOtp(true);
      toast({ title: t("auth.otpSent", "Code sent"), description: t("auth.otpSentDesc", "Check your SMS") });
    }
  };

  const handleVerifyPhone = async () => {
    const res = await verifyOTP(phone, phoneOtp);
    if (!res.success) {
      toast({ title: t("auth.invalidOTP", "Wrong code"), description: res.error, variant: "destructive" });
      return;
    }
    await fetch("/api/profile/phone", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber: phone }),
    });
    refetchSecurity();
    setShowPhoneOtp(false);
    setPhone("");
    setPhoneOtp("");
    toast({ title: t("auth.phoneVerified", "Phone verified!") });
  };

  const handleSendEmailVerification = async () => {
    setEmailVerifyLoading(true);
    const res = await fetch("/api/auth/verify-email/send", { method: "POST" });
    setEmailVerifyLoading(false);
    if (res.ok) {
      toast({
        title: t("profile.emailVerificationSent", "Verification email sent!"),
        description: t("profile.checkInbox", "Check your inbox and click the link."),
      });
    } else {
      const data = await res.json().catch(() => ({}));
      toast({ title: "Error", description: data.error ?? "Failed to send email", variant: "destructive" });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwNew.length < 6) {
      toast({ title: t("auth.passwordMin", "Password too short"), variant: "destructive" }); return;
    }
    if (pwNew !== pwConfirm) {
      toast({ title: t("auth.passwordsMatch", "Passwords don't match"), variant: "destructive" }); return;
    }
    setPwLoading(true);
    const res = await fetch("/api/profile/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pwCurrent, newPassword: pwNew }),
    });
    setPwLoading(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast({ title: "Error", description: data.error ?? "Failed to change password", variant: "destructive" });
    } else {
      toast({ title: t("profile.passwordChanged", "Password updated!") });
      setPwCurrent(""); setPwNew(""); setPwConfirm("");
    }
  };

  useEffect(() => {
    if (!isLoading && !formData) {
      setFormData({
        name: profile?.name ?? "",
        bio: profile?.bio ?? "",
        location: profile?.location ?? "",
        fitnessLevel: (profile?.fitnessLevel as FitnessLevel) ?? "beginner",
        yearsExperience: profile?.yearsExperience ?? 0,
        isCoach: profile?.isCoach ?? false,
        hourlyRate: Number(profile?.hourlyRate) || 0,
        specialties: (profile?.specialties as string[]) ?? [],
      });
    }
  }, [profile, isLoading, formData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    try {
      await updateProfile.mutateAsync({
        ...formData,
        hourlyRate: formData.isCoach ? formData.hourlyRate : null,
      });
      toast({
        title: t("profile.updatedTitle", "Profile updated!"),
        description: t("profile.updatedDesc", "Your changes have been saved."),
      });
    } catch (error: unknown) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  if (isLoading || !formData) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">

      {/* Header + status badges */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className={`w-16 h-16 ${profile?.isVip ? "ring-4 ring-yellow-400/30" : ""}`}>
              <AvatarImage src={profile?.avatarUrl ?? undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                {formData.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            {profile?.isVerified && (
              <div className="absolute -bottom-1 -right-1"><VerifiedBadge /></div>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-heading font-bold">{formData.name || t("profile.title", "My Profile")}</h1>
            <p className="text-sm text-muted-foreground">{t("profile.subtitle", "Manage your account settings and preferences")}</p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {profile?.isVip && <VipBadge />}
          {(profile?.isVerified || isPro) && <VerifiedBadge />}
          {isPro && (
            <Badge className="bg-primary/10 text-primary border-primary/30 flex items-center gap-1">
              <Crown className="w-3 h-3" /> Pro
            </Badge>
          )}
          {!profile?.isVip && !isPro && (
            <Link href="/vip">
              <Button variant="outline" size="sm" className="border-yellow-400/30 text-yellow-400 hover:bg-yellow-400/10">
                <Crown className="w-4 h-4 me-1" /> {t("profile.getVip", "Get VIP")}
              </Button>
            </Link>
          )}
          {!profile?.isVerified && !isPro && (
            <Link href="/vip">
              <Button variant="outline" size="sm" className="border-blue-400/30 text-blue-400 hover:bg-blue-400/10">
                <Shield className="w-4 h-4 me-1" /> {t("profile.getVerified", "Get Verified")}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="info">
        <TabsList className="w-full grid grid-cols-4">
          <TabsTrigger value="info" className="flex items-center gap-1.5">
            <UserCircle className="w-4 h-4" />
            <span className="hidden sm:inline">{t("profile.info", "Profile")}</span>
          </TabsTrigger>
          <TabsTrigger value="avatar" className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">{t("profile.avatar", "Avatar")}</span>
          </TabsTrigger>
          <TabsTrigger value="guild" className="flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">{t("profile.guild", "Guild")}</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-1.5">
            <Shield className="w-4 h-4" />
            <span className="hidden sm:inline">{t("profile.security", "Security")}</span>
          </TabsTrigger>
        </TabsList>

        {/* ── Profile Info Tab ── */}
        <TabsContent value="info" className="mt-4">
          <Card className={`bg-card border-border ${profile?.isVip ? "ring-2 ring-yellow-400/20" : ""}`}>
            <CardHeader>
              <CardTitle className="font-heading">{t("profile.info", "Profile Information")}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Avatar */}
                <div className="flex items-center gap-4 pb-2">
                  <Avatar className={`w-16 h-16 ${profile?.isVip ? "ring-4 ring-yellow-400/30" : ""}`}>
                    <AvatarImage src={profile?.avatarUrl ?? undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                      {formData.name?.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <Button type="button" variant="outline" size="sm">{t("profile.changePhoto", "Change Photo")}</Button>
                    <p className="text-xs text-muted-foreground mt-1">{t("profile.photoHint", "JPG, PNG or GIF. Max 2MB.")}</p>
                  </div>
                </div>

                {/* Full name */}
                <div className="space-y-2">
                  <Label htmlFor="name">{t("profile.fullName", "Full Name")}</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="bg-secondary border-border"
                  />
                </div>

                {/* Bio */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="bio">{t("profile.bio", "Bio")}</Label>
                    <AIProfileBio 
                      userData={formData} 
                      onBioGenerated={(bio) => setFormData({ ...formData, bio })} 
                    />
                  </div>
                  <Textarea
                    id="bio"
                    placeholder={t("profile.bioPlaceholder", "Tell us about yourself...")}
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="bg-secondary border-border"
                    rows={3}
                  />
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <Label htmlFor="location">{t("profile.location", "Location")}</Label>
                  <div className="relative">
                    <MapPin className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="location"
                      placeholder={t("profile.locationPlaceholder", "City, Country")}
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="ps-9 bg-secondary border-border"
                    />
                  </div>
                </div>

                {/* Fitness level */}
                <div className="space-y-2">
                  <Label>{t("profile.fitnessLevel", "Fitness Level")}</Label>
                  <Select
                    value={formData.fitnessLevel}
                    onValueChange={(v) => setFormData({ ...formData, fitnessLevel: v as FitnessLevel })}
                  >
                    <SelectTrigger className="bg-secondary border-border"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {fitnessLevelOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Years of training */}
                <div className="space-y-2">
                  <Label>{t("profile.yearsExperience", "Years of Training")}</Label>
                  <Input
                    type="number"
                    min="0"
                    max="50"
                    value={formData.yearsExperience}
                    onChange={(e) => setFormData({ ...formData, yearsExperience: parseInt(e.target.value) || 0 })}
                    className="bg-secondary border-border"
                  />
                </div>

                <AIPhysioAnalysis userData={{ fitnessLevel: formData.fitnessLevel, yearsExperience: formData.yearsExperience, specialties: formData.specialties }} />

                {/* Specialties */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    {t("profile.specialties", "Specialties")}
                  </Label>
                  <SpecialtiesInput
                    value={formData.specialties}
                    onChange={(v) => setFormData({ ...formData, specialties: v })}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("profile.specialtiesHint", "Add your sport specialties (press Enter or comma to add)")}
                  </p>
                </div>

                {/* Coach toggle */}
                <div className="space-y-4 pt-4 border-t border-border">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">{t("profile.becomeCoach", "Become a Coach")}</Label>
                      <p className="text-sm text-muted-foreground">{t("profile.becomeCoachDesc", "Offer training sessions to other athletes")}</p>
                    </div>
                    <Switch
                      checked={formData.isCoach}
                      onCheckedChange={(checked) => setFormData({ ...formData, isCoach: checked })}
                    />
                  </div>
                  {formData.isCoach && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-4">
                      <Label>{t("profile.hourlyRate", "Hourly Rate ($)")}</Label>
                      <Input
                        type="number"
                        min="0"
                        step="5"
                        value={formData.hourlyRate}
                        onChange={(e) => setFormData({ ...formData, hourlyRate: parseInt(e.target.value) || 0 })}
                        className="bg-secondary border-border"
                      />
                    </div>
                  )}
                </div>

                <Button type="submit" disabled={updateProfile.isPending} className="w-full">
                  {updateProfile.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin me-2" />
                  ) : (
                    <Save className="w-4 h-4 me-2" />
                  )}
                  {t("profile.saveChanges", "Save Changes")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Avatar Tab ── */}
        <TabsContent value="avatar" className="mt-4">
          <AvatarCustomizer />
        </TabsContent>

        {/* ── Guild Tab ── */}
        <TabsContent value="guild" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <Users className="w-5 h-5" /> {t("profile.guild", "Guild")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {t("profile.guildDesc", "Create your own guild and invite other athletes to join!")}
              </p>
              <CreateGuildFromProfile />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Security Tab ── */}
        <TabsContent value="security" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-400" />
                {t("profile.security", "Security")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">

              {/* Email verification */}
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{t("profile.emailVerification", "Email Verification")}</span>
                  </div>
                  {isGoogleUser ? (
                    <GoogleVerifiedBadge />
                  ) : security?.emailVerified ? (
                    <Badge className="bg-green-500/20 text-green-500 border-green-500/30 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {t("profile.verified", "Verified")}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-amber-500 border-amber-500/30">
                      {t("profile.notVerified", "Not verified")}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{security?.email}</p>
                {!isGoogleUser && !security?.emailVerified && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSendEmailVerification}
                    disabled={emailVerifyLoading}
                    className="w-full sm:w-auto"
                  >
                    {emailVerifyLoading && <Loader2 className="w-3 h-3 me-2 animate-spin" />}
                    <Mail className="w-3 h-3 me-2" />
                    {t("profile.sendVerificationEmail", "Send Verification Email")}
                  </Button>
                )}
              </div>

              <div className="border-t border-border" />

              {/* Phone verification */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{t("profile.phoneVerification", "Phone Verification")}</span>
                  </div>
                  {security?.phoneVerified ? (
                    <Badge className="bg-green-500/20 text-green-500 border-green-500/30 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {t("profile.verified", "Verified")}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-amber-500 border-amber-500/30">
                      {t("profile.notVerified", "Not verified")}
                    </Badge>
                  )}
                </div>
                {security?.phoneNumber && (
                  <p className="text-xs text-muted-foreground">{security.phoneNumber}</p>
                )}
                {!security?.phoneVerified && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Phone className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="+33 6 00 00 00 00"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="ps-9 bg-secondary border-border"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleSendPhoneOtp}
                        disabled={phoneLoading}
                      >
                        {phoneLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.sendCode", "Send Code")}
                      </Button>
                    </div>
                    {showPhoneOtp && (
                      <div className="flex gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
                        <Input
                          placeholder="123456"
                          value={phoneOtp}
                          onChange={(e) => setPhoneOtp(e.target.value)}
                          className="bg-secondary border-border"
                          maxLength={6}
                        />
                        <Button type="button" onClick={handleVerifyPhone}>
                          {t("auth.verify", "Verify")}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Change password — hidden for Google users */}
              {security?.hasPassword && !isGoogleUser && (
                <>
                  <div className="border-t border-border" />
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{t("profile.changePassword", "Change Password")}</span>
                    </div>
                    <form onSubmit={handleChangePassword} className="space-y-3">
                      <div className="relative">
                        <Lock className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          type={showPw ? "text" : "password"}
                          placeholder={t("profile.currentPassword", "Current password")}
                          value={pwCurrent}
                          onChange={(e) => setPwCurrent(e.target.value)}
                          className="ps-9 pe-10 bg-secondary border-border"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw(!showPw)}
                          className="absolute end-3 top-2.5 text-muted-foreground"
                        >
                          {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          type={showPw ? "text" : "password"}
                          placeholder={t("profile.newPassword", "New password")}
                          value={pwNew}
                          onChange={(e) => setPwNew(e.target.value)}
                          className="ps-9 bg-secondary border-border"
                        />
                      </div>
                      <div className="relative">
                        <Lock className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          type={showPw ? "text" : "password"}
                          placeholder={t("auth.confirmPassword", "Confirm new password")}
                          value={pwConfirm}
                          onChange={(e) => setPwConfirm(e.target.value)}
                          className="ps-9 bg-secondary border-border"
                        />
                      </div>
                      <Button type="submit" variant="outline" className="w-full sm:w-auto" disabled={pwLoading}>
                        {pwLoading && <Loader2 className="w-4 h-4 me-2 animate-spin" />}
                        {t("profile.updatePassword", "Update Password")}
                      </Button>
                    </form>
                  </div>
                </>
              )}

            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
