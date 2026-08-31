import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Returns sport zones the current user hasn't joined yet, ranked by how well
// they match the user's declared interests/category and by popularity —
// used as candidates for the "Suggested Sport Zones" AI modal on the community page.
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });
    const me = session.user.id;

    const [memberships, interests] = await Promise.all([
      prisma.zoneMember.findMany({ where: { userId: me }, select: { zoneId: true } }),
      prisma.userSportInterest.findMany({ where: { userId: me }, select: { zone: { select: { category: true } } } }),
    ]);
    const joinedIds = memberships.map((m) => m.zoneId);
    const interestCategories = Array.from(new Set(interests.map((i) => i.zone.category).filter((c): c is string => !!c)));

    const zones = await prisma.sportZone.findMany({
      where: { id: { notIn: joinedIds.length > 0 ? joinedIds : undefined } },
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        iconUrl: true,
        _count: { select: { members: true } },
      },
      take: 40,
      orderBy: { name: "asc" },
    });

    const ranked = zones
      .map((z) => ({
        id: z.id,
        name: z.name,
        description: z.description,
        category: z.category,
        iconUrl: z.iconUrl,
        memberCount: z._count.members,
        matchesInterest: !!z.category && interestCategories.includes(z.category),
      }))
      .sort((a, b) => {
        if (a.matchesInterest !== b.matchesInterest) return a.matchesInterest ? -1 : 1;
        return b.memberCount - a.memberCount;
      })
      .slice(0, 12);

    return NextResponse.json(ranked);
  } catch (error) {
    console.error("Zone suggestions error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
