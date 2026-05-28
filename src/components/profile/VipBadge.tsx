import { Crown, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";

export const VipBadge = () => {
  const { t } = useTranslation();
  return (
    <Badge className="bg-gradient-to-r from-yellow-400 to-amber-500 text-black text-xs">
      <Crown className="w-3 h-3 mr-1" /> {t("profile.vip", "VIP")}
    </Badge>
  );
};

export const VerifiedBadge = () => (
  <div className="bg-blue-500 rounded-full p-0.5 inline-flex">
    <CheckCircle2 className="w-3.5 h-3.5 text-white" />
  </div>
);
