import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const roles = await prisma.userRole.findMany({
      where: { userId: session.user.id },
    });

    return NextResponse.json(roles);
  } catch (error) {
    console.error("[ADMIN_ROLES_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
