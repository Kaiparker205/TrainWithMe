"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Lock, CheckCircle2, Sparkles, Gift, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { SYSTEM_AVATARS } from "@/constants/avatars";

interface ProfileData {
  level: number;
  avatarUrl: string | null;
}

const AvatarGallery = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: profile, isLoading } = useQuery<ProfileData>({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await fetch("/api/profile");
      if (!res.ok) throw new Error("Failed to load profile");
      return res.json();
    },
  });

  const selectAvatar = useMutation({
    mutationFn: async (avatarId: string) => {
      const res = await fetch("/api/profile/avatar/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarId }),
      });
      if (!res.ok) {
        const message = await res.text().catch(() => "");
        throw new Error(message || "Failed to select avatar");
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast({ title: t("avatar.avatarSelected", "Avatar updated!") });
    },
    onError: (e: Error) =>
      toast({ title: t("auth.errorTitle", "Error"), description: e.message, variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const userLevel = profile?.level ?? 1;
  const nextUnlock = SYSTEM_AVATARS
    .filter((a) => a.requiredLevel > userLevel)
    .sort((a, b) => a.requiredLevel - b.requiredLevel)[0];

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="font-heading flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          {t("avatar.chooseTitle", "Choose Your Avatar")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("avatar.chooseDesc", "Level up to unlock new avatars — they are gifts for your progress!")}
        </p>
        <div className="flex items-center gap-2 pt-1">
          <Badge variant="outline">{t("avatar.yourLevel", "Your level")}: {userLevel}</Badge>
          {nextUnlock && (
            <Badge className="bg-primary/10 text-primary border-primary/30 flex items-center gap-1">
              <Gift className="w-3 h-3" />
              {t("avatar.nextUnlock", "Next gift at level {{level}}", { level: nextUnlock.requiredLevel })}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
          {SYSTEM_AVATARS.map((avatar) => {
            const unlocked = userLevel >= avatar.requiredLevel;
            const isCurrent = profile?.avatarUrl === avatar.url;

            return (
              <button
                key={avatar.id}
                type="button"
                disabled={!unlocked || selectAvatar.isPending || isCurrent}
                onClick={() => selectAvatar.mutate(avatar.id)}
                className={`relative flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                  isCurrent
                    ? "border-primary bg-primary/10 ring-2 ring-primary/40"
                    : unlocked
                    ? "border-border hover:border-primary/50 hover:bg-secondary/50 cursor-pointer"
                    : "border-border opacity-60 cursor-not-allowed"
                }`}
              >
                <div className="relative">
                  <Avatar className={`w-16 h-16 ${!unlocked ? "grayscale" : ""}`}>
                    <AvatarImage src={avatar.url} />
                    <AvatarFallback>{avatar.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  {isCurrent && (
                    <CheckCircle2 className="absolute -bottom-1 -right-1 w-5 h-5 text-primary bg-background rounded-full" />
                  )}
                  {!unlocked && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-background/50">
                      <Lock className="w-5 h-5 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <span className="text-xs font-medium truncate w-full text-center">{avatar.name}</span>
                {unlocked ? (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    {isCurrent
                      ? t("avatar.current", "Current")
                      : t("avatar.unlocked", "Unlocked")}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-amber-500 border-amber-500/30">
                    {t("avatar.unlocksAt", "Level {{level}}", { level: avatar.requiredLevel })}
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default AvatarGallery;
