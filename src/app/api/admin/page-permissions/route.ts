import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { getPagePermissions } from "@/lib/pagePermissions";
import { ALL_APP_ROLES } from "@/constants/pagePermissions";

async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: new NextResponse("Unauthorized", { status: 401 }) };
  }
  const userRole = await prisma.userRole.findFirst({
    where: { userId: session.user.id, role: "SUPER_ADMIN" },
  });
  if (!userRole) {
    return { error: new NextResponse("Forbidden", { status: 403 }) };
  }
  return { session };
}

function sanitizeRoles(roles: unknown): string[] | null {
  if (!Array.isArray(roles)) return null;
  const valid = roles.filter((r): r is string =>
    (ALL_APP_ROLES as readonly string[]).includes(r)
  );
  // Super admins always keep access — never allow locking them out
  if (!valid.includes("SUPER_ADMIN")) valid.push("SUPER_ADMIN");
  return valid;
}

// GET /api/admin/page-permissions — full list (seeds defaults on first call)
export async function GET() {
  try {
    const guard = await requireSuperAdmin();
    if (guard.error) return guard.error;

    const permissions = await getPagePermissions();
    return NextResponse.json(permissions);
  } catch (error) {
    console.error("[ADMIN_PAGE_PERMISSIONS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/admin/page-permissions — add a page to the access table
export async function POST(req: Request) {
  try {
    const guard = await requireSuperAdmin();
    if (guard.error) return guard.error;

    const { path, label, roles } = await req.json();

    if (typeof path !== "string" || !path.startsWith("/") || /\s/.test(path)) {
      return NextResponse.json(
        { error: "Path must start with / and contain no spaces" },
        { status: 400 }
      );
    }
    if (typeof label !== "string" || !label.trim()) {
      return NextResponse.json({ error: "Label is required" }, { status: 400 });
    }

    const normalizedPath = path.length > 1 ? path.replace(/\/+$/, "") : path;
    const existing = await prisma.pagePermission.findUnique({
      where: { path: normalizedPath },
    });
    if (existing) {
      return NextResponse.json(
        { error: "This path is already in the table" },
        { status: 409 }
      );
    }

    const created = await prisma.pagePermission.create({
      data: {
        path: normalizedPath,
        label: label.trim(),
        roles: sanitizeRoles(roles) ?? [...ALL_APP_ROLES],
      },
    });
    return NextResponse.json(created);
  } catch (error) {
    console.error("[ADMIN_PAGE_PERMISSIONS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
