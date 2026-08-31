import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

// PATCH /api/admin/users/[id]/ban — ban or unban a user
// (roles granted the /admin/users page in the access matrix)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePageRole("/admin/users");
    if (guard.error) return guard.error;
    const session = guard.session;

    const { id } = await params;
    const { banned, reason } = await req.json();

    if (typeof banned !== "boolean") {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    if (id === session.user.id) {
      return new NextResponse("You cannot ban yourself", { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id },
      include: { roles: true },
    });

    if (!target) {
      return new NextResponse("User not found", { status: 404 });
    }

    if (banned && target.roles.some((r) => r.role === "SUPER_ADMIN")) {
      return new NextResponse("Super admins cannot be banned", { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        isBanned: banned,
        bannedAt: banned ? new Date() : null,
        banReason: banned ? (reason || null) : null,
      },
    });

    // Revoke database sessions so a banned user is signed out everywhere
    if (banned) {
      await prisma.session.deleteMany({ where: { userId: id } });
    }

    return NextResponse.json({
      id: updated.id,
      isBanned: updated.isBanned,
      bannedAt: updated.bannedAt,
      banReason: updated.banReason,
    });
  } catch (error) {
    console.error("[ADMIN_USERS_BAN_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
