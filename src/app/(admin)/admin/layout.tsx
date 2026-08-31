"use client";

import { ReactNode, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { useHasRole } from "@/hooks/useAdminRoles";
import { usePageAccess } from "@/hooks/usePageAccess";
import { cn } from "@/lib/utils";
import {
  Shield,
  LayoutDashboard,
  Users,
  Languages,
  Database,
  Crown,
  Settings,
  Bell,
  BarChart3,
  Activity,
  ShieldCheck,
  Download,
  Flame,
  Dumbbell,
  MessageSquare,
  ArrowLeft,
  Menu,
  X,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  CreditCard,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/roles", label: "Roles", icon: Crown },
  { href: "/admin/plans", label: "Plans & Pricing", icon: CreditCard },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: TrendingUp },
  { href: "/admin/exchange-rates", label: "Exchange Rates", icon: RefreshCw },
  { href: "/admin/zones", label: "Zones", icon: Dumbbell },
  { href: "/admin/challenges", label: "Challenges", icon: Flame },
  { href: "/admin/guilds", label: "Guilds", icon: Shield },
  { href: "/admin/content", label: "Content", icon: MessageSquare },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/activity", label: "Activity Logs", icon: Activity },
  { href: "/admin/moderation", label: "Moderation", icon: ShieldCheck },
  { href: "/admin/announcements", label: "Announcements", icon: Bell },
  { href: "/admin/database", label: "Database", icon: Database },
  { href: "/admin/codes", label: "Codes", icon: Download },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const subPages = [
  { href: "/admin/translations", label: "Translations", icon: Languages },
  { href: "/admin/seed-translations", label: "Seed Data", icon: Database },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuth();
  const { data: isSuperAdmin, isLoading } = useHasRole("SUPER_ADMIN");
  const { canAccess, isLoading: accessLoading } = usePageAccess();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Desktop sidebar visibility, persisted across sessions
  const [sidebarHidden, setSidebarHidden] = useState(false);
  useEffect(() => {
    setSidebarHidden(localStorage.getItem("admin-sidebar-hidden") === "true");
  }, []);
  const toggleSidebarHidden = () => {
    setSidebarHidden((prev) => {
      localStorage.setItem("admin-sidebar-hidden", String(!prev));
      return !prev;
    });
  };

  // Non-super-admins only see the admin pages their role was granted
  // in the access matrix (/admin/roles)
  const canSee = (href: string) => isSuperAdmin || canAccess(href);
  const visibleNavItems = navItems.filter((item) => canSee(item.href));
  const visibleSubPages = subPages.filter((item) => canSee(item.href));

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  if (isLoading || accessLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isSuperAdmin && !canAccess(pathname)) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center gap-4">
        <Shield className="w-16 h-16 text-muted-foreground" />
        <h2 className="text-2xl font-heading font-bold">
          {t("admin.accessDenied", "Access Denied")}
        </h2>
        <p className="text-muted-foreground">
          {t("admin.noPermission", "You do not have permission to view this page.")}
        </p>
        <Link href="/dashboard">
          <Button variant="outline" className="mt-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to App
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Floating "show sidebar" button (desktop, when hidden) */}
      {sidebarHidden && (
        <button
          onClick={toggleSidebarHidden}
          title="Show sidebar"
          className="hidden lg:flex fixed top-4 left-4 z-50 items-center justify-center w-9 h-9 rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <PanelLeftOpen className="w-5 h-5" />
        </button>
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col transform transition-transform duration-200",
          sidebarHidden && "lg:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo / Branding */}
        <div className="p-5 border-b border-border flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
              <Shield className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-heading font-bold leading-none">Admin</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Control Panel</p>
            </div>
          </div>
          <button
            className="hidden lg:block text-muted-foreground hover:text-foreground transition-colors"
            onClick={toggleSidebarHidden}
            title="Hide sidebar"
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
          <button
            className="lg:hidden text-muted-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 overflow-y-auto space-y-0.5">
          {visibleNavItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </Link>
            );
          })}

          {/* Divider + sub-pages */}
          {visibleSubPages.length > 0 && (
          <div className="pt-3 mt-3 border-t border-border space-y-0.5">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Tools
            </p>
            {visibleSubPages.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  )}
                >
                  <item.icon className="w-4 h-4 flex-shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          )}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-border space-y-1 flex-shrink-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to App
          </Link>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-muted-foreground hover:text-foreground"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span className="font-heading font-semibold text-sm">Admin Panel</span>
          </div>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-400 border border-red-500/30">
            <Crown className="w-3 h-3" />
            Super Admin
          </span>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
