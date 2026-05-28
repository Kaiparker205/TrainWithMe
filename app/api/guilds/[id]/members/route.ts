import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const members = await prisma.guildMember.findMany({
      where: { guildId: id },
      include: {
        user: {
          include: {
            profile: {
              include: { rank: true },
            },
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    // Shape to match page's GuildMember type:
    // { id, role (lowercase), profiles: { name, level, rank } }
    const shaped = members.map(({ user, role, ...rest }) => ({
      ...rest,
      role: role.toLowerCase(),
      image: user?.image ?? null,
      profiles: user?.profile
        ? {
            name: user.profile.name,
            level: user.profile.level,
            rank: user.profile.rank?.name ?? null,
          }
        : null,
    }));

    return NextResponse.json(shaped);
  } catch (error) {
    console.error("Guild Members GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
