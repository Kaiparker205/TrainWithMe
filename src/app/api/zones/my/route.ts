import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const memberships = await prisma.zoneMember.findMany({
      where: { userId: session.user.id },
      include: {
        zone: {
          include: {
            _count: { select: { members: true } },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    });

    const zones = memberships.map((m) => ({
      ...m.zone,
      member_count: m.zone._count.members,
    }));

    return NextResponse.json(zones);
  } catch (error) {
    console.error("My Zones GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
