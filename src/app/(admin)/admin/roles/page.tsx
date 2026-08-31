"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Shield, ShieldCheck, ShieldAlert, Crown, Users, Plus, Trash2, LayoutList } from "lucide-react";
import { toast } from "sonner";
import { ALL_APP_ROLES, PageAccessRole } from "@/constants/pagePermissions";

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

const matrixRoleIcons: Record<PageAccessRole, React.ReactNode> = {
  SUPER_ADMIN: <Crown className="w-3.5 h-3.5" />,
  ADMIN: <ShieldCheck className="w-3.5 h-3.5" />,
  MODERATOR: <ShieldAlert className="w-3.5 h-3.5" />,
  USER: <Users className="w-3.5 h-3.5" />,
};

interface PagePermission {
  id: string;
  path: string;
  label: string;
  roles: PageAccessRole[];
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ─── Page access matrix ───────────────────────────────────────────────────────

function PageAccessMatrix() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: permissions, isLoading } = useQuery<PagePermission[]>({
    queryKey: ["admin-page-permissions"],
    queryFn: () => apiFetch<PagePermission[]>("/api/admin/page-permissions"),
  });

  const [newPath, setNewPath] = useState("");
  const [newLabel, setNewLabel] = useState("");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-page-permissions"] });
    queryClient.invalidateQueries({ queryKey: ["page-permissions"] });
  };

  const updateRoles = useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: PageAccessRole[] }) =>
      apiFetch(`/api/admin/page-permissions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ roles }),
      }),
    onSuccess: () => {
      invalidate();
      toast.success(t("admin.accessUpdated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addPage = useMutation({
    mutationFn: () =>
      apiFetch("/api/admin/page-permissions", {
        method: "POST",
        body: JSON.stringify({ path: newPath.trim(), label: newLabel.trim() }),
      }),
    onSuccess: () => {
      invalidate();
      toast.success(t("admin.pageAdded"));
      setNewPath("");
      setNewLabel("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removePage = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/admin/page-permissions/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      invalidate();
      toast.success(t("admin.pageRemoved"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleRole = (perm: PagePermission, role: PageAccessRole, checked: boolean) => {
    const roles = checked
      ? [...perm.roles, role]
      : perm.roles.filter((r) => r !== role);
    updateRoles.mutate({ id: perm.id, roles });
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center gap-2">
          <LayoutList className="w-5 h-5 text-primary" />
          <CardTitle>{t("admin.pageAccess")}</CardTitle>
        </div>
        <CardDescription>{t("admin.pageAccessDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.page")}</TableHead>
                    {ALL_APP_ROLES.map((role) => (
                      <TableHead key={role} className="text-center">
                        <span className="flex items-center justify-center gap-1">
                          {matrixRoleIcons[role]}
                          {role}
                        </span>
                      </TableHead>
                    ))}
                    <TableHead className="text-center">{t("admin.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {permissions?.map((perm) => (
                    <TableRow key={perm.id}>
                      <TableCell>
                        <p className="font-medium">{perm.label}</p>
                        <p className="text-xs text-muted-foreground">{perm.path}</p>
                      </TableCell>
                      {ALL_APP_ROLES.map((role) => (
                        <TableCell key={role} className="text-center">
                          <Checkbox
                            checked={role === "SUPER_ADMIN" || perm.roles.includes(role)}
                            disabled={role === "SUPER_ADMIN" || updateRoles.isPending}
                            onCheckedChange={(checked) =>
                              toggleRole(perm, role, checked === true)
                            }
                            aria-label={`${perm.label} — ${role}`}
                          />
                        </TableCell>
                      ))}
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-red-500"
                          disabled={removePage.isPending}
                          onClick={() => removePage.mutate(perm.id)}
                          title={t("admin.removePage")}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {t("admin.superAdminAlwaysAccess")}
            </p>
            <div className="flex flex-wrap items-end gap-2 mt-4 pt-4 border-t border-border">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">{t("admin.pagePath")}</label>
                <Input
                  placeholder="/my-page"
                  value={newPath}
                  onChange={(e) => setNewPath(e.target.value)}
                  className="w-48"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">{t("admin.pageLabel")}</label>
                <Input
                  placeholder={t("admin.pageLabel")}
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="w-48"
                />
              </div>
              <Button
                onClick={() => addPage.mutate()}
                disabled={addPage.isPending || !newPath.trim() || !newLabel.trim()}
              >
                <Plus className="w-4 h-4 mr-1" />
                {t("admin.addPage")}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RolesPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <PageAccessMatrix />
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
    </div>
  );
}
