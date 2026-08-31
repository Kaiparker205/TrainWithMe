import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppRole } from "@prisma/client";
import { requirePageRole } from "@/lib/requirePageRole";

export async function POST(req: Request) {
  try {
    const guard = await requirePageRole("/admin/roles");
    if (guard.error) return guard.error;
    const session = guard.session;

    const { userId, role, action } = await req.json();

    if (!userId || !role || !action) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Only an actual SUPER_ADMIN may grant or revoke the SUPER_ADMIN role —
    // a delegated admin must not be able to escalate to full control
    if (role === "SUPER_ADMIN") {
      const actorIsSuperAdmin = await prisma.userRole.findFirst({
        where: { userId: session.user.id, role: "SUPER_ADMIN" },
      });
      if (!actorIsSuperAdmin) {
        return new NextResponse("Only super admins can manage the SUPER_ADMIN role", {
          status: 403,
        });
      }
    }

    if (action === "assign") {
      const data = await prisma.userRole.upsert({
        where: {
          userId_role: {
            userId,
            role: role as AppRole,
          },
        },
        update: {},
        create: {
          userId,
          role: role as AppRole,
        },
      });
      return NextResponse.json(data);
    } else if (action === "remove") {
      await prisma.userRole.deleteMany({
        where: {
          userId,
          role: role as AppRole,
        },
      });
      return new NextResponse(null, { status: 204 });
    }

    return new NextResponse("Invalid action", { status: 400 });
  } catch (error) {
    console.error("[ADMIN_ROLES_MANAGE_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
