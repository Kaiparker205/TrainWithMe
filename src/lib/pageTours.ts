// Per-page intro tours for the floating "Start Tour" button.
// Pages listed in ROUTES_WITH_OWN_TOUR already ship their own inline tour,
// so the floating button is hidden there to avoid a duplicate.

export interface PageTourStep {
  /** CSS selector; omit for a centered popover (works even on mobile). */
  element?: string;
  titleKey: string;
  titleFallback: string;
  descKey: string;
  descFallback: string;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
}

export const ROUTES_WITH_OWN_TOUR = ["/dashboard", "/training", "/exercises", "/zones"];

// Route → the intro line describing that page. The tour then appends a shared
// "how to navigate" step, so every page gets a short, useful walkthrough.
const PAGE_INTROS: Record<string, { key: string; title: string; desc: string }> = {
  "/ai-coach":        { key: "aiCoach",      title: "AI Coach",        desc: "Chat with your AI coach, upload a video for form analysis, or use the live pose camera to count reps." },
  "/profile":         { key: "profile",      title: "Your Profile",    desc: "Edit your info and bio, unlock avatars and 3D characters as you level up, and manage your account security." },
  "/guilds":          { key: "guilds",       title: "Guilds",          desc: "Join or lead a guild, create weekly events, and earn XP together to climb the guild leaderboard." },
  "/guides":          { key: "guides",       title: "Guides",          desc: "Read and share training guides written by the community." },
  "/challenges":      { key: "challenges",   title: "Challenges",      desc: "Enter your guild into weekly challenges — your combined XP competes for podium rewards." },
  "/community":       { key: "community",    title: "Community",       desc: "Share posts, photos and videos, and see what other athletes are doing." },
  "/partners":        { key: "partners",     title: "Partners",        desc: "Find training partners and chat with them." },
  "/leaderboards":    { key: "leaderboards", title: "Leaderboards",    desc: "See the top athletes, coaches, guilds, streaks and events across TrainWithMe." },
  "/achievements":    { key: "achievements", title: "Achievements",    desc: "Track the badges you've earned and see what to unlock next." },
  "/map":             { key: "map",          title: "Training Map",    desc: "Discover training locations, zones and nearby coaches on the map." },
  "/vip":             { key: "vip",          title: "VIP Store",       desc: "Upgrade to VIP for exclusive perks, or get the verified badge." },
  "/coaches":         { key: "coaches",      title: "Coaches",         desc: "Browse coaches, view their profiles and portfolios, and book sessions." },
  "/my-coach":        { key: "myCoach",      title: "My Coach",        desc: "Message your coach and follow the training and nutrition plans they assign you." },
  "/coach-dashboard": { key: "coachDash",    title: "Coach Dashboard", desc: "Manage your clients, build plans, track their progress and read your reviews." },
  "/plans":           { key: "plans",        title: "Plans",           desc: "Browse and follow training plans." },
  "/progress":        { key: "progress",     title: "Progress",        desc: "Log your body metrics and workouts, and watch your trends over time." },
  "/sprint-games":    { key: "sprintGames",  title: "Sprint Games",    desc: "Play quick fitness mini-games to earn XP." },
};

export function getPageTour(pathname: string): PageTourStep[] {
  // Match the most specific known prefix (handles dynamic routes like /coach/[id]).
  const intro =
    PAGE_INTROS[pathname] ??
    Object.entries(PAGE_INTROS).find(([route]) => pathname.startsWith(route + "/"))?.[1] ??
    { key: "page", title: "This Page", desc: "This is where you manage this part of TrainWithMe." };

  return [
    {
      element: '[data-tour="page-content"]',
      titleKey: `tour.page.${intro.key}.title`,
      titleFallback: intro.title,
      descKey: `tour.page.${intro.key}.desc`,
      descFallback: intro.desc,
      side: "top",
      align: "center",
    },
    {
      // No element → centered popover, reliable on mobile where the sidebar is hidden.
      titleKey: "tour.nav.title",
      titleFallback: "Getting around",
      descKey: "tour.nav.desc",
      descFallback: "Use the sidebar on the left to move between Training, Coaching, Community and Personal sections. You can replay this tour anytime from the help button.",
    },
  ];
}
