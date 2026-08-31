import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

export async function GET() {
  try {
    const guard = await requirePageRole("/admin/users");
    if (guard.error) return guard.error;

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
      is_banned: profile.user.isBanned,
      ban_reason: profile.user.banReason,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("[ADMIN_USERS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
