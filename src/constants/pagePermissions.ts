export const ALL_APP_ROLES = ["SUPER_ADMIN", "ADMIN", "MODERATOR", "USER"] as const;

export type PageAccessRole = (typeof ALL_APP_ROLES)[number];

// Default page list seeded into the PagePermission table on first use.
// App pages default to every role; admin pages default to SUPER_ADMIN only.
// Access is managed from /admin/roles.
export const DEFAULT_PAGE_PERMISSIONS: {
  path: string;
  label: string;
  roles?: PageAccessRole[];
}[] = [
  { path: "/dashboard", label: "Dashboard" },
  { path: "/ai-coach", label: "AI Coach" },
  { path: "/exercises", label: "Exercise Library" },
  { path: "/zones", label: "Training Zones" },
  { path: "/plans", label: "Training Plans" },
  { path: "/training", label: "My Training" },
  { path: "/sprint-games", label: "Sprint Games" },
  { path: "/progress", label: "My Progress" },
  { path: "/coaches", label: "Coaches" },
  { path: "/my-coach", label: "My Coach" },
  { path: "/coach-dashboard", label: "Coach Portal" },
  { path: "/guilds", label: "Guilds" },
  { path: "/guides", label: "Guides" },
  { path: "/challenges", label: "Challenges" },
  { path: "/community", label: "Community" },
  { path: "/partners", label: "Partners" },
  { path: "/leaderboards", label: "Leaderboards" },
  { path: "/achievements", label: "Achievements" },
  { path: "/map", label: "Map" },
  { path: "/profile", label: "Profile" },
  { path: "/vip", label: "VIP Store" },
  { path: "/price-converter", label: "Price Converter" },
  // Admin panel pages — SUPER_ADMIN only by default; check extra roles to delegate
  { path: "/admin", label: "Admin: Overview", roles: ["SUPER_ADMIN"] },
  { path: "/admin/users", label: "Admin: Users", roles: ["SUPER_ADMIN"] },
  { path: "/admin/roles", label: "Admin: Roles", roles: ["SUPER_ADMIN"] },
  { path: "/admin/plans", label: "Admin: Plans & Pricing", roles: ["SUPER_ADMIN"] },
  { path: "/admin/subscriptions", label: "Admin: Subscriptions", roles: ["SUPER_ADMIN"] },
  { path: "/admin/exchange-rates", label: "Admin: Exchange Rates", roles: ["SUPER_ADMIN"] },
  { path: "/admin/zones", label: "Admin: Zones", roles: ["SUPER_ADMIN"] },
  { path: "/admin/challenges", label: "Admin: Challenges", roles: ["SUPER_ADMIN"] },
  { path: "/admin/guilds", label: "Admin: Guilds", roles: ["SUPER_ADMIN"] },
  { path: "/admin/content", label: "Admin: Content", roles: ["SUPER_ADMIN"] },
  { path: "/admin/analytics", label: "Admin: Analytics", roles: ["SUPER_ADMIN"] },
  { path: "/admin/activity", label: "Admin: Activity Logs", roles: ["SUPER_ADMIN"] },
  { path: "/admin/moderation", label: "Admin: Moderation", roles: ["SUPER_ADMIN"] },
  { path: "/admin/announcements", label: "Admin: Announcements", roles: ["SUPER_ADMIN"] },
  { path: "/admin/database", label: "Admin: Database", roles: ["SUPER_ADMIN"] },
  { path: "/admin/codes", label: "Admin: Codes", roles: ["SUPER_ADMIN"] },
  { path: "/admin/settings", label: "Admin: Settings", roles: ["SUPER_ADMIN"] },
  { path: "/admin/translations", label: "Admin: Translations", roles: ["SUPER_ADMIN"] },
  { path: "/admin/seed-translations", label: "Admin: Seed Data", roles: ["SUPER_ADMIN"] },
];
