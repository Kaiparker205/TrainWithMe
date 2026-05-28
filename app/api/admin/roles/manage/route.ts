import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { AppRole } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Check if user is SUPER_ADMIN
    const userRole = await prisma.userRole.findFirst({
      where: {
        userId: session.user.id,
        role: "SUPER_ADMIN",
      },
    });

    if (!userRole) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const { userId, role, action } = await req.json();

    if (!userId || !role || !action) {
      return new NextResponse("Missing required fields", { status: 400 });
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
