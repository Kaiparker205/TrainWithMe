"use client";

import { ReactNode, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { usePageAccess } from "@/hooks/usePageAccess";

// Blocks pages the user's role has no access to (managed from /admin/roles)
export function PageAccessGuard({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const { canAccess, isLoading } = usePageAccess();

  const allowed = canAccess(pathname);
  // If /dashboard itself is blocked, fall back to the public landing page
  const redirectTarget = canAccess("/dashboard") ? "/dashboard" : "/";

  useEffect(() => {
    if (!isLoading && !allowed) {
      toast.error(t("admin.accessDenied"));
      router.replace(redirectTarget);
    }
  }, [isLoading, allowed, redirectTarget, router, t]);

  if (!isLoading && !allowed) return null;

  return <>{children}</>;
}
