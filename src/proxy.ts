import NextAuth from "next-auth";
import authConfig from "./auth.config";
import {
  DEFAULT_LOGIN_REDIRECT,
  apiAuthPrefix,
  authRoutes,
  publicRoutes,
} from "@/routes";
import { getPagePermissions } from "@/lib/pagePermissions";

const { auth } = NextAuth(authConfig);

// Short-lived cache so we don't hit the DB on every request.
// Access changes made at /admin/roles apply within TTL_MS.
const TTL_MS = 10_000;
let permCache: { data: { path: string; roles: string[] }[]; ts: number } | null = null;

async function loadPermissions() {
  if (permCache && Date.now() - permCache.ts < TTL_MS) return permCache.data;
  const rows = await getPagePermissions();
  const data = rows.map((r) => ({
    path: r.path,
    roles: Array.isArray(r.roles) ? (r.roles as string[]) : [],
  }));
  permCache = { data, ts: Date.now() };
  return data;
}

// Longest matching prefix wins, so "/zones/special" can differ from "/zones"
function findRule(
  permissions: { path: string; roles: string[] }[],
  pathname: string
) {
  return permissions
    .filter((p) => pathname === p.path || pathname.startsWith(p.path + "/"))
    .sort((a, b) => b.path.length - a.path.length)[0];
}

export default auth(async (req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  const isApiAuthRoute = nextUrl.pathname.startsWith(apiAuthPrefix);
  const isPublicRoute = publicRoutes.some((route) => {
    if (route === "/") {
      return nextUrl.pathname === "/";
    }
    if (route.endsWith("*")) {
      return nextUrl.pathname.startsWith(route.slice(0, -1));
    }
    return nextUrl.pathname === route;
  });
  const isAuthRoute = authRoutes.includes(nextUrl.pathname);
  const isApiRoute = nextUrl.pathname.startsWith("/api");

  // 1. Allow API Auth routes (e.g., login, session callback)
  if (isApiAuthRoute) {
    return;
  }

  // 2. Handle Authentication routes (pages in the (public)/auth group)
  // If user is already logged in, redirect them away from the login page to dashboard
  if (isAuthRoute) {
    if (isLoggedIn) {
      return Response.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl));
    }
    return;
  }

  // 3. Handle Protected routes (all pages in the (protected) group)
  // and generic API routes. Everything not explicitly public is protected.
  if (!isLoggedIn && !isPublicRoute) {
    // For API calls, return 401 instead of a redirect
    if (isApiRoute) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    // For pages, redirect to login
    let callbackUrl = nextUrl.pathname;
    if (nextUrl.search) {
      callbackUrl += nextUrl.search;
    }

    const encodedCallbackUrl = encodeURIComponent(callbackUrl);

    return Response.redirect(new URL(
      `/auth?callbackUrl=${encodedCallbackUrl}`,
      nextUrl
    ));
  }

  // 4. Role-based access to pages and APIs (managed at /admin/roles).
  // API routes inherit the matching page rule ("/api/zones" -> "/zones")
  // unless an explicit "/api/..." row exists in the table.
  // "/api/admin/roles" returns the caller's OWN roles and feeds every user's
  // menu — exempt it so the "/admin/roles" page rule can't block it.
  const isSelfRolesRoute = nextUrl.pathname === "/api/admin/roles";
  if (isLoggedIn && !isPublicRoute && !isSelfRolesRoute) {
    const sessionRoles = req.auth?.user?.roles;
    const roles = sessionRoles && sessionRoles.length > 0 ? sessionRoles : ["USER"];

    if (!roles.includes("SUPER_ADMIN")) {
      try {
        const permissions = await loadPermissions();
        let rule = findRule(permissions, nextUrl.pathname);
        if (!rule && isApiRoute) {
          rule = findRule(permissions, nextUrl.pathname.slice("/api".length));
        }

        if (rule && !rule.roles.some((r) => roles.includes(r))) {
          if (isApiRoute) {
            return new Response(JSON.stringify({ error: "Forbidden" }), {
              status: 403,
              headers: { "Content-Type": "application/json" },
            });
          }
          const dashboardRule = findRule(permissions, "/dashboard");
          const target =
            !dashboardRule || dashboardRule.roles.some((r) => roles.includes(r))
              ? "/dashboard"
              : "/";
          if (nextUrl.pathname !== target) {
            return Response.redirect(new URL(target, nextUrl));
          }
        }
      } catch (error) {
        // Fail open: an access-control outage must not take the whole app down
        console.error("[PROXY_PAGE_ACCESS]", error);
      }
    }
  }

  return;
});

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
};
