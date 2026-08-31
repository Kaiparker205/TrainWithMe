import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { getPagePermissions } from "@/lib/pagePermissions";
import type { Session } from "next-auth";

type GuardResult =
  | { error: NextResponse; session?: undefined }
  | { error?: undefined; session: Session };

// Authorizes an API request against the page-access matrix (/admin/roles).
// SUPER_ADMIN always passes. Other roles pass only if the matrix rule for
// `pagePath` (longest prefix match) grants one of their roles; no rule
// means deny — use this for admin surfaces only.
export async function requirePageRole(pagePath: string): Promise<GuardResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: new NextResponse("Unauthorized", { status: 401 }) };
  }

  const userRoles = await prisma.userRole.findMany({
    where: { userId: session.user.id },
    select: { role: true },
  });
  const roles = userRoles.map((r) => r.role as string);
  if (roles.includes("SUPER_ADMIN")) return { session };

  const permissions = await getPagePermissions();
  const rule = permissions
    .filter((p) => pagePath === p.path || pagePath.startsWith(p.path + "/"))
    .sort((a, b) => b.path.length - a.path.length)[0];

  const allowed =
    !!rule &&
    Array.isArray(rule.roles) &&
    (rule.roles as string[]).some((r) => roles.includes(r));

  if (!allowed) {
    return { error: new NextResponse("Forbidden", { status: 403 }) };
  }
  return { session };
}
