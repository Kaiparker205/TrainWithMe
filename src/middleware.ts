import NextAuth from "next-auth";
import authConfig from "./auth.config";
import {
  DEFAULT_LOGIN_REDIRECT,
  apiAuthPrefix,
  authRoutes,
  publicRoutes,
} from "@/routes";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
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
        headers: { "Content-Type": "application/json" }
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

  return;
});

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
};
