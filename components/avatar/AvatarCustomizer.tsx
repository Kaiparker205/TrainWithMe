import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAvatarItems, useUserAvatar, useCreateAvatar, useUpdateAvatar } from "@/hooks/useAvatar";
import { useProfile } from "@/hooks/useProfile";
import { Palette, Shirt, User, Footprints, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import Avatar3D, { type AvatarAnimation } from "./Avatar3D";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";

const skinTones = ["#FFE0BD", "#FFCD94", "#E0AC69", "#C68642", "#8D5524", "#6B4423"];
const bodyTypes = ["slim", "athletic", "muscular"] as const;

const animations: AvatarAnimation[] = [
  "Standing",
  "Falling",
  "Jump Push Up",
  "Mma Kick",
  "Jab Cross",
  "Illegal Elbow Punch",
  "Lead Jab",
  "Situps",
  "Standard Walk",
  "Typing"
];

interface AvatarCustomizerProps {
  onClose?: () => void;
}

const AvatarCustomizer = ({ onClose }: AvatarCustomizerProps) => {
  const { t } = useTranslation();
  const { data: avatarItems } = useAvatarItems();
  const { data: userAvatar } = useUserAvatar();
  const { data: profile } = useProfile();
  const createAvatar = useCreateAvatar();
  const updateAvatar = useUpdateAvatar();

  const [skinTone, setSkinTone] = useState("#E0AC69");
  const [hairColor, setHairColor] = useState("#2C1810");
  const [bodyType, setBodyType] = useState("athletic");
  const [selectedShirtColor, setSelectedShirtColor] = useState("#4ECDC4");
  const [selectedPantsColor, setSelectedPantsColor] = useState("#2C3E50");
  const [selectedShoesColor, setSelectedShoesColor] = useState("#FFFFFF");
  const [selectedAnimation, setSelectedAnimation] = useState<AvatarAnimation>("Standing");

  useEffect(() => {
    if (userAvatar) {
      setSkinTone(userAvatar.skin_tone || "#E0AC69");
      setHairColor(userAvatar.hair_color || "#2C1810");
      setBodyType(userAvatar.body_type || "athletic");
    }
  }, [userAvatar]);

  const hairItems = avatarItems?.filter(i => i.category === "hair") || [];
  const shirtItems = avatarItems?.filter(i => i.category === "shirt") || [];
  const pantsItems = avatarItems?.filter(i => i.category === "pants") || [];
  const shoesItems = avatarItems?.filter(i => i.category === "shoes") || [];

  const handleSave = async () => {
    try {
      const avatarData = {
        skin_tone: skinTone,
        hair_color: hairColor,
        body_type: bodyType,
        equipped_items: {
          shirt_color: selectedShirtColor,
          pants_color: selectedPantsColor,
          shoes_color: selectedShoesColor,
        },
      };

      if (userAvatar) {
        await updateAvatar.mutateAsync(avatarData);
      } else {
        await createAvatar.mutateAsync(avatarData);
      }
      toast.success(t("avatar.savedSuccess", "Avatar saved!"));
      onClose?.();
    } catch {
      toast.error(t("avatar.saveFailed", "Failed to save avatar"));
    }
  };

  const isSaving = createAvatar.isPending || updateAvatar.isPending;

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
            <Avatar3D animation={selectedAnimation} headFollow />
          </div>
          <div className="mt-4 text-center">
            <p className="text-lg font-heading font-bold">
              {profile?.full_name || t("avatar.athlete", "Athlete")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("avatar.levelRank", "Level {{level}} • {{rank}}", {
                level: profile?.level || 1,
                rank: profile?.rank || t("avatar.rankBronze", "Bronze"),
              })}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Customization Options */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="font-heading">{t("avatar.customize", "Customize")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="body" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-secondary">
              <TabsTrigger value="body" className="text-xs sm:text-sm flex items-center gap-1">
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">{t("avatar.body", "Body")}</span>
              </TabsTrigger>
              <TabsTrigger value="shirt" className="text-xs sm:text-sm flex items-center gap-1">
                <Shirt className="w-4 h-4" />
                <span className="hidden sm:inline">{t("avatar.shirt", "Shirt")}</span>
              </TabsTrigger>
              <TabsTrigger value="pants" className="text-xs sm:text-sm flex items-center gap-1">
                <Palette className="w-4 h-4" />
                <span className="hidden sm:inline">{t("avatar.pants", "Pants")}</span>
              </TabsTrigger>
              <TabsTrigger value="shoes" className="text-xs sm:text-sm flex items-center gap-1">
                <Footprints className="w-4 h-4" />
                <span className="hidden sm:inline">{t("avatar.shoes", "Shoes")}</span>
              </TabsTrigger>
              <TabsTrigger value="animation" className="text-xs sm:text-sm flex items-center gap-1">
                <Sparkles className="w-4 h-4" />
                <span className="hidden sm:inline">{t("avatar.animation", "Action")}</span>
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[300px] mt-4">
              <TabsContent value="body" className="space-y-6 mt-0">
                <div>
                  <h4 className="text-sm font-medium mb-3">{t("avatar.skinTone", "Skin Tone")}</h4>
                  <div className="flex flex-wrap gap-2">
                    {skinTones.map((tone) => (
                      <button
                        key={tone}
                        onClick={() => setSkinTone(tone)}
                        className={`w-10 h-10 rounded-full border-2 transition-all ${
                          skinTone === tone
                            ? "border-primary scale-110 ring-2 ring-primary/50"
                            : "border-border hover:border-primary/50"
                        }`}
                        style={{ backgroundColor: tone }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-3">{t("avatar.hairColor", "Hair Color")}</h4>
                  <div className="flex flex-wrap gap-2">
                    {hairItems[0]?.color_options?.map((color: string) => (
                      <button
                        key={color}
                        onClick={() => setHairColor(color)}
                        className={`w-10 h-10 rounded-full border-2 transition-all ${
                          hairColor === color
                            ? "border-primary scale-110 ring-2 ring-primary/50"
                            : "border-border hover:border-primary/50"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-3">{t("avatar.bodyType", "Body Type")}</h4>
                  <div className="flex gap-2">
                    {bodyTypes.map((type) => (
                      <Button
                        key={type}
                        variant={bodyType === type ? "default" : "outline"}
                        size="sm"
                        onClick={() => setBodyType(type)}
                      >
                        {t(`avatar.bodyType.${type}`, type)}
                      </Button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="shirt" className="space-y-4 mt-0">
                <h4 className="text-sm font-medium mb-3">{t("avatar.shirtColor", "Shirt Color")}</h4>
                <div className="grid grid-cols-6 gap-2">
                  {shirtItems.flatMap(item =>
                    item.color_options?.map((color: string) => (
                      <button
                        key={`${item.id}-${color}`}
                        onClick={() => setSelectedShirtColor(color)}
                        className={`w-10 h-10 rounded-lg border-2 transition-all ${
                          selectedShirtColor === color
                            ? "border-primary scale-110 ring-2 ring-primary/50"
                            : "border-border hover:border-primary/50"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="pants" className="space-y-4 mt-0">
                <h4 className="text-sm font-medium mb-3">{t("avatar.pantsColor", "Pants Color")}</h4>
                <div className="grid grid-cols-6 gap-2">
                  {pantsItems.flatMap(item =>
                    item.color_options?.map((color: string) => (
                      <button
                        key={`${item.id}-${color}`}
                        onClick={() => setSelectedPantsColor(color)}
                        className={`w-10 h-10 rounded-lg border-2 transition-all ${
                          selectedPantsColor === color
                            ? "border-primary scale-110 ring-2 ring-primary/50"
                            : "border-border hover:border-primary/50"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="shoes" className="space-y-4 mt-0">
                <h4 className="text-sm font-medium mb-3">{t("avatar.shoesColor", "Shoes Color")}</h4>
                <div className="grid grid-cols-6 gap-2">
                  {shoesItems.flatMap(item =>
                    item.color_options?.map((color: string) => (
                      <button
                        key={`${item.id}-${color}`}
                        onClick={() => setSelectedShoesColor(color)}
                        className={`w-10 h-10 rounded-lg border-2 transition-all ${
                          selectedShoesColor === color
                            ? "border-primary scale-110 ring-2 ring-primary/50"
                            : "border-border hover:border-primary/50"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="animation" className="space-y-4 mt-0">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium mb-3">{t("avatar.previewAnimation", "Preview Animation")}</h4>
                    <p className="text-xs text-muted-foreground mb-4">
                      {t("avatar.animationDesc", "Test how your avatar looks with different athletic movements.")}
                    </p>
                    <Select 
                      value={selectedAnimation} 
                      onValueChange={(v) => setSelectedAnimation(v as AvatarAnimation)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("avatar.selectAnimation", "Select animation")} />
                      </SelectTrigger>
                      <SelectContent>
                        {animations.map((anim) => (
                          <SelectItem key={anim} value={anim}>
                            {anim}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {animations.slice(0, 4).map((anim) => (
                      <Button
                        key={anim}
                        variant={selectedAnimation === anim ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedAnimation(anim)}
                        className="text-xs"
                      >
                        {anim}
                      </Button>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>

          <div className="flex gap-3 mt-6">
            <Button onClick={handleSave} className="flex-1" disabled={isSaving}>
              {isSaving ? t("avatar.saving", "Saving...") : t("avatar.saveAvatar", "Save Avatar")}
            </Button>
            {onClose && (
              <Button variant="outline" onClick={onClose}>
                {t("common.cancel", "Cancel")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AvatarCustomizer;
