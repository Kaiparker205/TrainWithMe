import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const zoneId = searchParams.get("zoneId");

    const guilds = await prisma.guild.findMany({
      where: zoneId ? {} : {},
      include: {
        _count: { select: { members: true } },
      },
      orderBy: { xp: "desc" },
    });

    // Shape to match page's Guild type: { id, name, description, member_count, xp_total }
    const shaped = guilds.map(({ _count, xp, ...rest }) => ({
      ...rest,
      member_count: _count.members,
      xp_total: xp,
    }));

    return NextResponse.json(shaped);

  } catch (error) {
    console.error("Guilds GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { name, description, logoUrl } = body;

    const result = await prisma.$transaction(async (tx) => {
      const guild = await tx.guild.create({
        data: {
          name,
          description,
          logoUrl,
        },
      });

      const userId = session.user!.id!;
      await tx.guildMember.create({
        data: {
          guildId: guild.id,
          userId,
          role: "LEADER",
        },
      });

      return guild;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Guild POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
