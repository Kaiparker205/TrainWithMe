import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import authConfig from "./auth.config";
import { addGuildXP } from "@/lib/challenges";

const LOGIN_XP = 10;
const LOGIN_XP_REASON = "🔑 Daily login";

async function awardDailyLoginXP(userId: string) {
  try {
    // Build a "today" window in UTC
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    // Check if already awarded today
    const existing = await prisma.xPTransaction.findFirst({
      where: { userId, reason: LOGIN_XP_REASON, createdAt: { gte: todayStart, lt: todayEnd } },
    });
    if (existing) return;

    await prisma.$transaction(async (tx) => {
      await tx.xPTransaction.create({ data: { userId, amount: LOGIN_XP, reason: LOGIN_XP_REASON } });
      await addGuildXP(tx, userId, LOGIN_XP);

      const profile = await tx.profile.findUnique({ where: { userId } });
      if (!profile) return;

      const newXP = profile.xp + LOGIN_XP;
      const newLevel = Math.floor(newXP / 100) + 1;

      const rank = await tx.rank.findFirst({
        where: { minLevel: { lte: newLevel } },
        orderBy: { minLevel: "desc" },
      });

      await tx.profile.update({
        where: { userId },
        data: { xp: newXP, level: newLevel, ...(rank ? { rankId: rank.id } : {}) },
      });
    });
  } catch (err) {
    console.error("awardDailyLoginXP error:", err);
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/auth",
  },
  events: {
    async signIn({ user }) {
      if (user?.id) await awardDailyLoginXP(user.id);
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user }) {
      if (!user?.id) return true;
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { isBanned: true },
      });
      return !dbUser?.isBanned;
    },
    async jwt({ token, user }) {
      if (user) {
        // Fetch roles for the user
        const userRoles = await prisma.userRole.findMany({
          where: { userId: user.id },
          select: { role: true },
        });
        token.roles = userRoles.map((r) => r.role);
        // Kept for backwards compatibility with code reading a single role
        token.role = userRoles.length > 0 ? userRoles[0].role : "USER";
      }
      // Periodically re-check ban status (revokes already-issued JWT sessions)
      // and refresh roles so role changes propagate without re-login
      if (token.sub) {
        const now = Date.now();
        const lastCheck = typeof token.banCheckedAt === "number" ? token.banCheckedAt : 0;
        if (now - lastCheck > 5 * 60 * 1000) {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.sub },
            select: { isBanned: true, roles: { select: { role: true } } },
          });
          if (dbUser?.isBanned) return null;
          if (dbUser) {
            token.roles = dbUser.roles.map((r) => r.role);
            token.role = dbUser.roles.length > 0 ? dbUser.roles[0].role : "USER";
          }
          token.banCheckedAt = now;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub;
        session.user.role = token.role as string;
        session.user.roles = (token.roles as string[] | undefined) ?? [];
      }
      return session;
    },
  },
  providers: [
    ...authConfig.providers,
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });

        if (!user || !user.password) return null;

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        if (!isValid) return null;

        return {
          id: user.id,
          name: user.email,
          email: user.email,
        };
      },
    }),
  ],
});