import Google from "next-auth/providers/google";
import type { NextAuthConfig } from "next-auth";

// Notice this is only the configuration, it doesn't contain Prisma or bcrypt
// which are not compatible with the Edge Runtime (middleware)
export default {
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;

      const isApiAuthRoute = nextUrl.pathname.startsWith("/api/auth");
      const isPublicRoute = ["/", "/api/translations", "/api/webhooks/stripe"].some(route => 
        nextUrl.pathname === route || nextUrl.pathname.startsWith(route + "/")
      );
      const isAuthRoute = ["/auth"].includes(nextUrl.pathname);

      if (isApiAuthRoute) {
        return true;
      }

      if (isAuthRoute) {
        if (isLoggedIn) {
          return Response.redirect(new URL("/dashboard", nextUrl));
        }
        return true;
      }

      if (!isLoggedIn && !isPublicRoute) {
        return Response.redirect(new URL("/auth", nextUrl));
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
