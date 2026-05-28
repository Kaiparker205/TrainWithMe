"use client";
import { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { useHasRole } from "@/hooks/useAdminRoles";
import { Button } from "@/components/ui/button";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import {
  LayoutDashboard,
  Users,
  MapPin,
  TrendingUp,
  BookOpen,
  User,
  LogOut,
  Menu,
  X,
  Brain,
  Shield,
  MessageSquare,
  Dumbbell,
  GraduationCap,
  Trophy,
  DollarSign,
  Medal,
  Flame,
  Crown,
  ChevronDown,
  Handshake,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import CurrencySwitcher from "@/components/CurrencySwitcher";
import { DailyLoginReward } from "@/components/gamification/DailyLoginReward";

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const { t, i18n } = useTranslation();
  const { signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { data: isSuperAdmin } = useHasRole("SUPER_ADMIN");

  const standaloneItems = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { href: "/ai-coach", label: t("nav.aiCoach"), icon: Brain },
  ];

  const navGroups = [
    {
      label: t("nav.zonesTitle"),
      items: [
        { href: "/zones", label: t("nav.zones"), icon: Dumbbell },
        { href: "/plans", label: t("nav.plans"), icon: BookOpen },
        { href: "/coaches", label: t("nav.coaches"), icon: Users },
        { href: "/my-coach", label: t("nav.myCoach", "My Coach"), icon: Handshake },
        { href: "/coach-dashboard", label: t("nav.coachDashboard"), icon: GraduationCap },
      ],
    },
    {
      label: t("nav.communityTitle"),
      items: [
        { href: "/guilds", label: t("nav.guilds"), icon: Shield },
        { href: "/guides", label: t("nav.guides", "Guides"), icon: BookOpen },
        { href: "/challenges", label: t("nav.challenges"), icon: Flame },
        { href: "/community", label: t("nav.community"), icon: MessageSquare },
        { href: "/partners", label: t("nav.partners", "Partners"), icon: Handshake },
        { href: "/leaderboards", label: t("nav.leaderboards"), icon: Trophy },
      ],
    },
    {
      label: t("nav.personalTitle"),
      items: [
        { href: "/achievements", label: t("nav.achievements"), icon: Medal },
        { href: "/training", label: t("nav.training", "My Training"), icon: Dumbbell },
        { href: "/progress", label: t("nav.progress"), icon: TrendingUp },
        { href: "/map", label: t("nav.map"), icon: MapPin },
        { href: "/profile", label: t("nav.profile"), icon: User },
        { href: "/vip", label: t("nav.vipStore"), icon: Crown },
      ],
    },
  ];

  const [openGroups, setOpenGroups] = useState<string[]>(
    navGroups
      .filter((g) => g.items.some((i) => pathname === i.href))
      .map((g) => g.label)
  );

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  const isRtl = i18n.language === "ar";

  return (
    <div className="min-h-screen bg-background flex" dir={isRtl ? "rtl" : "ltr"}>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:static inset-y-0 z-50 w-64 bg-card border-border transform transition-transform duration-200",
          isRtl ? "right-0 border-l" : "left-0 border-r",
          sidebarOpen
            ? "translate-x-0"
            : isRtl
            ? "translate-x-full lg:translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-border flex items-center justify-between">
            <Link href="/" className="text-xl font-heading font-bold">
              Train<span className="text-primary">With</span>Me
            </Link>
            <button
              className="lg:hidden text-muted-foreground"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={24} />
            </button>
          </div>

          {/* Navigation with scroll */}
          <nav className="flex-1 p-4 overflow-y-auto scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
            <div className="space-y-1">
              {/* Standalone items */}
              {standaloneItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                );
              })}

              {/* Grouped items with dropdowns */}
              {navGroups.map((group) => {
                const isOpen = openGroups.includes(group.label);
                const hasActiveChild = group.items.some((i) => pathname === i.href);
                return (
                  <div key={group.label}>
                    <button
                      onClick={() => toggleGroup(group.label)}
                      className={cn(
                        "flex items-center justify-between w-full px-4 py-3 rounded-lg transition-colors text-sm font-semibold uppercase tracking-wider",
                        hasActiveChild
                          ? "text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <span>{group.label}</span>
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 transition-transform duration-200",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    <div
                      className={cn(
                        "overflow-hidden transition-all duration-200",
                        isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                      )}
                    >
                      <div className={cn("space-y-1 pb-1", isRtl ? "pr-2" : "pl-2")}>
                        {group.items.map((item) => {
                          const isActive = pathname === item.href;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                                isActive
                                  ? "bg-primary text-primary-foreground"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                              }`}
                            >
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium text-sm">{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Admin Link (only for super admins) */}
          {isSuperAdmin && (
            <div className="p-4 border-t border-border">
              <Link
                href="/admin"
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  pathname === "/admin"
                    ? "bg-red-500/20 text-red-400"
                    : "text-red-400/70 hover:bg-red-500/10 hover:text-red-400"
                }`}
              >
                <Crown className="w-5 h-5" />
                <span className="font-medium">{t("nav.admin")}</span>
              </Link>
            </div>
          )}

          {/* Language & Currency Switcher */}
          <div className="p-4 border-t border-border flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <CurrencySwitcher />
            </div>
          </div>

          {/* Sign Out */}
          <div className="p-4 border-t border-border">
            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground hover:text-foreground"
              onClick={handleSignOut}
            >
              <LogOut className={cn("w-5 h-5", isRtl ? "ml-3" : "mr-3")} />
              {t("nav.signOut")}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 bg-card border-b border-border p-4 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-foreground"
          >
            <Menu size={24} />
          </button>
          <span className="font-heading font-bold">
            Train<span className="text-primary">With</span>Me
          </span>
          <div className="w-6" />
        </header>

        <DailyLoginReward />

        {/* Announcements */}
        <AnnouncementBanner />

        {/* Page Content */}
        <div className="p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
};

export default DashboardLayout;
