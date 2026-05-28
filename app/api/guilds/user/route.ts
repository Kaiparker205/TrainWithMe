import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const membership = await prisma.guildMember.findFirst({
      where: { userId: session.user.id },
      include: {
        guild: {
          include: {
            _count: { select: { members: true } },
          },
        },
      },
    });

    if (!membership) return NextResponse.json(null);

    // Shape the response to match the page's expected structure:
    // { guild_id, role, guilds: { id, name, description, member_count, xp_total } }
    const { guild, role, ...rest } = membership;
    const shaped = {
      ...rest,
      role: role.toLowerCase(),
      guild_id: membership.guildId,
      guilds: {
        id: guild.id,
        name: guild.name,
        description: guild.description,
        member_count: guild._count.members,
        xp_total: guild.xp,
        level: guild.level,
        xp: guild.xp,
      },
    };

    return NextResponse.json(shaped);
  } catch (error) {
    console.error("User Guild GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
