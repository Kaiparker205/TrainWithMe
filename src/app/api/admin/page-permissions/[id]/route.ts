import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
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

// PATCH /api/admin/page-permissions/[id] — update allowed roles (and/or label)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireSuperAdmin();
    if (guard.error) return guard.error;

    const { id } = await params;
    const { roles, label } = await req.json();

    const data: { roles?: string[]; label?: string } = {};
    if (roles !== undefined) {
      if (!Array.isArray(roles)) {
        return NextResponse.json({ error: "roles must be an array" }, { status: 400 });
      }
      const valid = roles.filter((r): r is string =>
        (ALL_APP_ROLES as readonly string[]).includes(r)
      );
      // Super admins always keep access — never allow locking them out
      if (!valid.includes("SUPER_ADMIN")) valid.push("SUPER_ADMIN");
      data.roles = valid;
    }
    if (label !== undefined) {
      if (typeof label !== "string" || !label.trim()) {
        return NextResponse.json({ error: "Label cannot be empty" }, { status: 400 });
      }
      data.label = label.trim();
    }
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const updated = await prisma.pagePermission.update({ where: { id }, data });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("[ADMIN_PAGE_PERMISSIONS_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE /api/admin/page-permissions/[id] — remove a page from the access table
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireSuperAdmin();
    if (guard.error) return guard.error;

    const { id } = await params;
    await prisma.pagePermission.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[ADMIN_PAGE_PERMISSIONS_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
