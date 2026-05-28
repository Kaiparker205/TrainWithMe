import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import authConfig from "./auth.config";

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
    async jwt({ token, user }) {
      if (user) {
        // Fetch roles for the user
        const userRoles = await prisma.userRole.findMany({
          where: { userId: user.id },
          select: { role: true },
        });
        // Simplification: take the first role or highest role
        // You might want to store an array or a specific role
        token.role = userRoles.length > 0 ? userRoles[0].role : "USER";
      }
      return token;
    },
    async session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub;
        session.user.role = token.role as string;
      }
      return session;
    },
    ...authConfig.callbacks,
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