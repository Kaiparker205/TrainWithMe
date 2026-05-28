import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";

export type AppRole = "SUPER_ADMIN" | "ADMIN" | "MODERATOR" | "USER";

export interface UserRole {
  id: string;
  userId: string;
  role: AppRole;
  createdAt: string;
}

// Check if current user has a specific role
export const useHasRole = (role: AppRole) => {
  const { data: roles, isLoading } = useUserRoles();
  
  return useQuery({
    queryKey: ["has-role", role, roles],
    queryFn: () => {
      if (isLoading || !roles) return false;
      return roles.some((r) => r.role === role);
    },
    enabled: !isLoading && !!roles,
  });
};

// Check if current user is admin (SUPER_ADMIN or ADMIN)
export const useIsAdmin = () => {
  const { data: roles, isLoading } = useUserRoles();
  
  return useQuery({
    queryKey: ["is-admin", roles],
    queryFn: () => {
      if (isLoading || !roles) return false;
      return roles.some((r) => r.role === "SUPER_ADMIN" || r.role === "ADMIN");
    },
    enabled: !isLoading && !!roles,
  });
};

// Get current user's roles
export const useUserRoles = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ["user-roles", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const response = await fetch("/api/admin/roles");
      if (!response.ok) throw new Error("Failed to fetch user roles");
      
      return response.json() as Promise<UserRole[]>;
    },
    enabled: !!user?.id,
  });
};

// Get all users with their roles (SUPER_ADMIN only)
export const useAllUsersWithRoles = () => {
  const { data: isSuperAdmin } = useHasRole("SUPER_ADMIN");
  
  return useQuery({
    queryKey: ["all-users-with-roles"],
    queryFn: async () => {
      const response = await fetch("/api/admin/users");
      if (!response.ok) throw new Error("Failed to fetch all users with roles");
      
      return response.json() as Promise<any[]>;
    },
    enabled: !!isSuperAdmin,
  });
};

// Assign role to user (SUPER_ADMIN only)
export const useAssignRole = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const response = await fetch("/api/admin/roles/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role, action: "assign" }),
      });
      if (!response.ok) throw new Error("Failed to assign role");
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-users-with-roles"] });
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
    },
  });
};

// Remove role from user (SUPER_ADMIN only)
export const useRemoveRole = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const response = await fetch("/api/admin/roles/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role, action: "remove" }),
      });
      if (!response.ok) throw new Error("Failed to remove role");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-users-with-roles"] });
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
    },
  });
};

// Admin stats
export const useAdminStats = () => {
  const { data: isSuperAdmin } = useHasRole("SUPER_ADMIN");
  
  return useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const response = await fetch("/api/admin/stats");
      if (!response.ok) throw new Error("Failed to fetch admin stats");
      
      return response.json() as Promise<{
        totalUsers: number;
        totalZones: number;
        totalGuilds: number;
        activeChallenges: number;
      }>;
    },
    enabled: !!isSuperAdmin,
  });
};
