import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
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

    const profiles = await prisma.profile.findMany({
      include: {
        user: {
          include: {
            roles: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Flatten data to match the expected format in hook
    const result = profiles.map((profile) => ({
      id: profile.id,
      user_id: profile.userId,
      full_name: profile.name,
      avatar_url: profile.avatarUrl,
      created_at: profile.createdAt,
      roles: profile.user.roles,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("[ADMIN_USERS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
