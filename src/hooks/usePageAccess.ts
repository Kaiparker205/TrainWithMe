"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUserRoles, AppRole } from "@/hooks/useAdminRoles";

interface PageAccessEntry {
  path: string;
  roles: AppRole[];
}

// Role-based page access, managed from /admin/roles.
// A page not present in the table is accessible to everyone.
export const usePageAccess = () => {
  const { data: roles, isLoading: rolesLoading } = useUserRoles();

  const { data: permissions, isLoading: permissionsLoading } = useQuery<PageAccessEntry[]>({
    queryKey: ["page-permissions"],
    queryFn: async () => {
      const res = await fetch("/api/page-permissions");
      if (!res.ok) throw new Error("Failed to fetch page permissions");
      return res.json();
    },
    staleTime: 60 * 1000,
  });

  const isLoading = rolesLoading || permissionsLoading;

  // Users without an explicit role row count as USER
  const myRoles: AppRole[] =
    roles && roles.length > 0 ? roles.map((r) => r.role) : ["USER"];

  const canAccess = useCallback(
    (pathname: string): boolean => {
      if (!permissions) return true; // fail open until loaded — the API stays role-guarded
      if (myRoles.includes("SUPER_ADMIN")) return true;

      // Longest matching prefix wins so "/zones/special" can differ from "/zones"
      const entry = permissions
        .filter((p) => pathname === p.path || pathname.startsWith(p.path + "/"))
        .sort((a, b) => b.path.length - a.path.length)[0];

      if (!entry) return true;
      return entry.roles.some((r) => myRoles.includes(r));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [permissions, JSON.stringify(myRoles)]
  );

  return { canAccess, isLoading };
};
