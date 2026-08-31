"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Shield,
  Users,
  UserPlus,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Crown,
  Search,
  Ban,
  UserCheck,
  Filter,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 10;
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type AppRole = "SUPER_ADMIN" | "ADMIN" | "MODERATOR" | "USER";

interface UserWithRoles {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  roles: { id: string; role: AppRole }[];
  is_banned: boolean;
  ban_reason: string | null;
}

type StatusFilter = "ALL" | "ACTIVE" | "BANNED";
type RoleFilter = "ALL" | AppRole;

interface RoleCode {
  id: number;
  type: string;
  englishDescription: string;
  frenchDescription: string;
  arabicDescription: string;
  order: number | null;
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

// ─── Styling maps ─────────────────────────────────────────────────────────────

const roleColors: Record<AppRole, string> = {
  SUPER_ADMIN: "bg-red-500/20 text-red-400 border-red-500/50",
  ADMIN: "bg-orange-500/20 text-orange-400 border-orange-500/50",
  MODERATOR: "bg-blue-500/20 text-blue-400 border-blue-500/50",
  USER: "bg-gray-500/20 text-gray-400 border-gray-500/50",
};

const roleIcons: Record<AppRole, React.ReactNode> = {
  SUPER_ADMIN: <Crown className="w-3 h-3" />,
  ADMIN: <ShieldCheck className="w-3 h-3" />,
  MODERATOR: <ShieldAlert className="w-3 h-3" />,
  USER: <Users className="w-3 h-3" />,
};

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: users, isLoading: loadingUsers } = useQuery<UserWithRoles[]>({
    queryKey: ["admin-users"],
    queryFn: () => apiFetch<UserWithRoles[]>("/api/admin/users"),
  });

  const { data: roleCodes = [] } = useQuery<RoleCode[]>({
    queryKey: ["codes-role"],
    queryFn: () => apiFetch<RoleCode[]>("/api/codes?category=ROLE&exploitable=true"),
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<AppRole>("USER");
  const [banTarget, setBanTarget] = useState<UserWithRoles | null>(null);
  const [banReason, setBanReason] = useState("");
  const [page, setPage] = useState(1);

  const assignRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: AppRole }) =>
      apiFetch("/api/admin/roles/manage", {
        method: "POST",
        body: JSON.stringify({ userId, role, action: "assign" }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Role assigned successfully");
      setSelectedUser(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: AppRole }) =>
      apiFetch("/api/admin/roles/manage", {
        method: "POST",
        body: JSON.stringify({ userId, role, action: "remove" }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Role removed successfully");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const banUser = useMutation({
    mutationFn: ({ userId, banned, reason }: { userId: string; banned: boolean; reason?: string }) =>
      apiFetch(`/api/admin/users/${userId}/ban`, {
        method: "PATCH",
        body: JSON.stringify({ banned, reason }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success(variables.banned ? t("admin.userBanned") : t("admin.userUnbanned"));
      setBanTarget(null);
      setBanReason("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filteredUsers = users?.filter((u) => {
    const matchesSearch =
      !searchQuery ||
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole =
      roleFilter === "ALL" || u.roles.some((r) => r.role === roleFilter);
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "BANNED" ? u.is_banned : !u.is_banned);
    return matchesSearch && matchesRole && matchesStatus;
  });
  const pagedUsers = filteredUsers?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle>{t("admin.manageUsers")}</CardTitle>
            <CardDescription>{t("admin.manageUsersDesc")}</CardDescription>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("admin.searchUsers")}
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                className="pl-9 w-64"
              />
            </div>
            <Select
              value={roleFilter}
              onValueChange={(v) => { setRoleFilter(v as RoleFilter); setPage(1); }}
            >
              <SelectTrigger className="w-44">
                <Filter className="w-4 h-4 mr-1 text-muted-foreground" />
                <SelectValue placeholder={t("admin.filterByRole")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("admin.allRoles")}</SelectItem>
                {(Object.keys(roleColors) as AppRole[]).map((role) => (
                  <SelectItem key={role} value={role}>
                    <span className="flex items-center gap-2">
                      {roleIcons[role]}
                      {role}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(v) => { setStatusFilter(v as StatusFilter); setPage(1); }}
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder={t("admin.filterByStatus")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("admin.allStatuses")}</SelectItem>
                <SelectItem value="ACTIVE">{t("admin.active")}</SelectItem>
                <SelectItem value="BANNED">{t("admin.banned")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loadingUsers ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.user")}</TableHead>
                  <TableHead>{t("admin.roles")}</TableHead>
                  <TableHead>{t("admin.status")}</TableHead>
                  <TableHead>{t("admin.joined")}</TableHead>
                  <TableHead>{t("admin.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedUsers?.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={user.avatar_url ?? ""} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {user.full_name?.charAt(0) ?? "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{user.full_name ?? "Unknown"}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[150px]">
                            {user.user_id}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.length > 0 ? (
                          user.roles.map((r) => (
                            <Badge
                              key={r.id}
                              variant="outline"
                              className={`${roleColors[r.role]} flex items-center gap-1`}
                            >
                              {roleIcons[r.role]}
                              {r.role}
                              <button
                                onClick={() => removeRole.mutate({ userId: user.user_id, role: r.role })}
                                className="ml-1 hover:text-red-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </Badge>
                          ))
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            {t("admin.noRoles")}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.is_banned ? (
                        <Badge
                          variant="outline"
                          className="bg-red-500/20 text-red-400 border-red-500/50 flex items-center gap-1 w-fit"
                          title={user.ban_reason ?? undefined}
                        >
                          <Ban className="w-3 h-3" />
                          {t("admin.banned")}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-green-500/20 text-green-400 border-green-500/50 flex items-center gap-1 w-fit"
                        >
                          <UserCheck className="w-3 h-3" />
                          {t("admin.active")}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedUser(user.user_id)}
                          >
                            <UserPlus className="w-4 h-4 mr-1" />
                            {t("admin.assignRole")}
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>
                              {t("admin.assignRoleTo")} {user.full_name}
                            </DialogTitle>
                            <DialogDescription>
                              {t("admin.selectRoleToAssign")}
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 pt-4">
                            <Select
                              value={selectedRole}
                              onValueChange={(v) => setSelectedRole(v as AppRole)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder={t("admin.selectRole")} />
                              </SelectTrigger>
                              <SelectContent>
                                {roleCodes.map((rc) => (
                                  <SelectItem key={rc.type} value={rc.type}>
                                    <span className="flex items-center gap-2">
                                      {roleIcons[rc.type as AppRole] ?? <Shield className="w-4 h-4" />}
                                      {rc.englishDescription}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              onClick={() => {
                                if (selectedUser && selectedRole) {
                                  assignRole.mutate({ userId: selectedUser, role: selectedRole });
                                }
                              }}
                              disabled={assignRole.isPending}
                              className="w-full"
                            >
                              {assignRole.isPending
                                ? t("admin.assigning")
                                : t("admin.assignRole")}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                      {user.is_banned ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-green-500 hover:text-green-600"
                          disabled={banUser.isPending}
                          onClick={() =>
                            banUser.mutate({ userId: user.user_id, banned: false })
                          }
                        >
                          <UserCheck className="w-4 h-4 mr-1" />
                          {t("admin.unban")}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-500 hover:text-red-600"
                          onClick={() => {
                            setBanTarget(user);
                            setBanReason("");
                          }}
                        >
                          <Ban className="w-4 h-4 mr-1" />
                          {t("admin.ban")}
                        </Button>
                      )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              total={filteredUsers?.length ?? 0}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </CardContent>
      <Dialog
        open={!!banTarget}
        onOpenChange={(open) => {
          if (!open) setBanTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("admin.banUser")} — {banTarget?.full_name ?? "Unknown"}
            </DialogTitle>
            <DialogDescription>{t("admin.banUserDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Textarea
              placeholder={t("admin.banReasonPlaceholder")}
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
            />
            <Button
              variant="destructive"
              className="w-full"
              disabled={banUser.isPending}
              onClick={() => {
                if (banTarget) {
                  banUser.mutate({
                    userId: banTarget.user_id,
                    banned: true,
                    reason: banReason.trim() || undefined,
                  });
                }
              }}
            >
              <Ban className="w-4 h-4 mr-1" />
              {banUser.isPending ? t("admin.banning") : t("admin.confirmBan")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
