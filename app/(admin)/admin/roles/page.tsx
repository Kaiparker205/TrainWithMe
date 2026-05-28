"use client";

import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Shield, ShieldCheck, ShieldAlert, Crown, Users } from "lucide-react";

type AppRole = "super_admin" | "admin" | "moderator" | "user";

const roleColors: Record<AppRole, string> = {
  super_admin: "bg-red-500/20 text-red-400 border-red-500/50",
  admin: "bg-orange-500/20 text-orange-400 border-orange-500/50",
  moderator: "bg-blue-500/20 text-blue-400 border-blue-500/50",
  user: "bg-gray-500/20 text-gray-400 border-gray-500/50",
};

const roleIcons: Record<AppRole, React.ReactNode> = {
  super_admin: <Crown className="w-4 h-4" />,
  admin: <ShieldCheck className="w-4 h-4" />,
  moderator: <ShieldAlert className="w-4 h-4" />,
  user: <Users className="w-4 h-4" />,
};

export default function RolesPage() {
  const { t } = useTranslation();

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle>{t("admin.rolePermissions")}</CardTitle>
        <CardDescription>{t("admin.rolePermissionsDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          {(["super_admin", "admin", "moderator", "user"] as AppRole[]).map((role) => (
            <div
              key={role}
              className={`p-4 rounded-lg border ${roleColors[role]} bg-opacity-10`}
            >
              <div className="flex items-center gap-3 mb-2">
                {roleIcons[role]}
                <h3 className="font-bold capitalize">{role.replace("_", " ")}</h3>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                {role === "super_admin" && (
                  <>
                    <li>• {t("admin.fullSystemAccess")}</li>
                    <li>• {t("admin.manageAllUsersRoles")}</li>
                    <li>• {t("admin.systemConfiguration")}</li>
                    <li>• {t("admin.viewAllAnalytics")}</li>
                    <li>• {t("admin.manageZonesChallenges")}</li>
                  </>
                )}
                {role === "admin" && (
                  <>
                    <li>• {t("admin.manageContentPerm")}</li>
                    <li>• {t("admin.moderateUsers")}</li>
                    <li>• {t("admin.viewAnalytics")}</li>
                  </>
                )}
                {role === "moderator" && (
                  <>
                    <li>• {t("admin.moderateContent")}</li>
                    <li>• {t("admin.handleReports")}</li>
                    <li>• {t("admin.manageCommunityPosts")}</li>
                  </>
                )}
                {role === "user" && (
                  <>
                    <li>• {t("admin.basicAppAccess")}</li>
                    <li>• {t("admin.createContent")}</li>
                    <li>• {t("admin.joinCommunities")}</li>
                  </>
                )}
              </ul>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
