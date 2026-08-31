"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock, CheckCircle2, Sparkles, Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useProfile } from "@/hooks/useProfile";
import { useUserAvatar, useUpdateAvatar } from "@/hooks/useAvatar";
import { AVATAR_MOVES, AVATAR_SKINS } from "@/constants/avatars";
import { setAvatarSkin } from "@/lib/avatarSkinStore";
import Avatar3D, { type AvatarAnimation } from "./Avatar3D";

const Avatar3DGallery = () => {
  const { t } = useTranslation();
  const { data: profile } = useProfile();
  const { data: userAvatar } = useUserAvatar();
  const updateAvatar = useUpdateAvatar();

  const savedMove = (userAvatar?.animation as AvatarAnimation) || "Standing";
  const savedSkin = userAvatar?.skin || "classic";
  const [previewMove, setPreviewMove] = useState<AvatarAnimation>(savedMove);
  const [previewSkin, setPreviewSkin] = useState(savedSkin);

  useEffect(() => {
    setPreviewMove(savedMove);
  }, [savedMove]);

  useEffect(() => {
    setPreviewSkin(savedSkin);
    setAvatarSkin(savedSkin);
  }, [savedSkin]);

  const userLevel = profile?.level ?? 1;
  const nextUnlock = [...AVATAR_MOVES, ...AVATAR_SKINS]
    .filter((m) => m.requiredLevel > userLevel)
    .sort((a, b) => a.requiredLevel - b.requiredLevel)[0];

  const handleSelect = async (animation: string) => {
    setPreviewMove(animation as AvatarAnimation);
    try {
      await updateAvatar.mutateAsync({ animation } as any);
      toast.success(t("avatar.moveSelected", "Move saved! Your avatar performs it in the zones."));
    } catch (e: any) {
      toast.error(e.message || t("avatar.saveFailed", "Failed to save avatar"));
    }
  };

  const handleSelectSkin = async (skin: string) => {
    setPreviewSkin(skin);
    try {
      await updateAvatar.mutateAsync({ skin } as any);
      setAvatarSkin(skin);
      toast.success(t("avatar.skinSelected", "Character saved! It appears in the zones too."));
    } catch (e: any) {
      setPreviewSkin(savedSkin);
      toast.error(e.message || t("avatar.saveFailed", "Failed to save avatar"));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 3D Preview */}
      <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-border">
        <CardHeader className="pb-2">
          <CardTitle className="font-heading flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            {t("avatar.yourAvatar", "Your Avatar")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] rounded-lg overflow-hidden bg-gradient-to-b from-secondary/50 to-background">
            <Avatar3D animation={previewMove} skin={previewSkin} headFollow />
          </div>
          <div className="mt-4 text-center">
            <p className="text-lg font-heading font-bold">
              {profile?.name || t("avatar.athlete", "Athlete")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("avatar.levelRank", "Level {{level}} • {{rank}}", {
                level: userLevel,
                rank: profile?.rank?.name || t("avatar.rankBronze", "Bronze"),
              })}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Moves gallery */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="font-heading">{t("avatar.collectionTitle", "3D Avatar Collection")}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {t("avatar.collectionDesc", "Level up to unlock new characters and moves — they appear in the zones!")}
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
        <CardContent className="space-y-6">
          {/* Character skins */}
          <div>
            <h4 className="text-sm font-medium mb-2">{t("avatar.skinsTitle", "Characters")}</h4>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {AVATAR_SKINS.map((skinItem) => {
                const unlocked = userLevel >= skinItem.requiredLevel;
                const isCurrent = savedSkin === skinItem.id;

                return (
                  <button
                    key={skinItem.id}
                    type="button"
                    disabled={!unlocked || updateAvatar.isPending || isCurrent}
                    onClick={() => handleSelectSkin(skinItem.id)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border-2 transition-all ${
                      isCurrent
                        ? "border-primary bg-primary/10"
                        : unlocked
                        ? "border-border hover:border-primary hover:bg-primary/5 cursor-pointer"
                        : "border-border opacity-60 cursor-not-allowed"
                    }`}
                  >
                    <span
                      className={`relative w-8 h-8 rounded-full border border-border shadow-inner ${!unlocked ? "grayscale" : ""}`}
                      style={{ background: `radial-gradient(circle at 35% 30%, ${skinItem.swatch}, #333)` }}
                    >
                      {!unlocked && (
                        <Lock className="absolute inset-0 m-auto w-3.5 h-3.5 text-white/90" />
                      )}
                      {isCurrent && (
                        <CheckCircle2 className="absolute -bottom-1 -right-1 w-4 h-4 text-primary bg-background rounded-full" />
                      )}
                    </span>
                    <span className="text-[11px] font-medium truncate w-full text-center">{skinItem.name}</span>
                    {!unlocked && (
                      <span className="text-[10px] text-amber-500">
                        {t("avatar.unlocksAt", "Level {{level}}", { level: skinItem.requiredLevel })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Signature moves */}
          <div>
          <h4 className="text-sm font-medium mb-2">{t("avatar.movesTitle", "Signature Moves")}</h4>
          <div className="grid grid-cols-2 gap-2">
            {AVATAR_MOVES.map((move) => {
              const unlocked = userLevel >= move.requiredLevel;
              const isCurrent = savedMove === move.animation;

              return (
                <button
                  key={move.animation}
                  type="button"
                  disabled={!unlocked || updateAvatar.isPending || isCurrent}
                  onClick={() => handleSelect(move.animation)}
                  className={`relative flex items-center gap-3 p-3 rounded-lg border-2 text-left transition-all ${
                    isCurrent
                      ? "border-primary bg-primary/10"
                      : unlocked
                      ? "border-border hover:border-primary hover:bg-primary/5 cursor-pointer"
                      : "border-border opacity-60 cursor-not-allowed"
                  }`}
                >
                  <span className={`text-2xl leading-none ${!unlocked ? "grayscale" : ""}`}>{move.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{move.label}</p>
                    {unlocked ? (
                      isCurrent ? (
                        <span className="flex items-center gap-1 text-[11px] text-primary">
                          <CheckCircle2 className="w-3 h-3" />
                          {t("avatar.current", "Current")}
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">{t("avatar.unlocked", "Unlocked")}</span>
                      )
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] text-amber-500">
                        <Lock className="w-3 h-3" />
                        {t("avatar.unlocksAt", "Level {{level}}", { level: move.requiredLevel })}
                      </span>
                    )}
                  </div>
                  {updateAvatar.isPending && previewMove === move.animation && !isCurrent && (
                    <Loader2 className="w-4 h-4 animate-spin absolute top-2 right-2 text-primary" />
                  )}
                </button>
              );
            })}
          </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Avatar3DGallery;
