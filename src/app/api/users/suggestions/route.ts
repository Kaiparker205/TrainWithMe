import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Returns a pool of community members the current user doesn't already follow,
// ranked by how many sport zones they share — used as candidates for the
// "Suggested People to Follow" AI modal on the community page.
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });
    const me = session.user.id;

    const [myZones, following] = await Promise.all([
      prisma.zoneMember.findMany({ where: { userId: me }, select: { zoneId: true } }),
      prisma.userFollow.findMany({ where: { followerId: me }, select: { followingId: true } }),
    ]);
    const myZoneIds = myZones.map((z) => z.zoneId);
    const excludeIds = [me, ...following.map((f) => f.followingId)];

    const candidates = await prisma.user.findMany({
      where: { id: { notIn: excludeIds }, profile: { isNot: null } },
      select: {
        id: true,
        profile: {
          select: { name: true, avatarUrl: true, bio: true, level: true, isCoach: true, fitnessLevel: true },
        },
        zoneMemberships: { select: { zone: { select: { id: true, name: true } } } },
      },
      take: 40,
      orderBy: { createdAt: "desc" },
    });

    const ranked = candidates
      .map((u) => {
        const sharedZones = u.zoneMemberships.map((zm) => zm.zone).filter((z) => myZoneIds.includes(z.id));
        return {
          id: u.id,
          name: u.profile?.name || "Member",
          avatarUrl: u.profile?.avatarUrl ?? null,
          bio: u.profile?.bio ?? null,
          level: u.profile?.level ?? null,
          isCoach: u.profile?.isCoach ?? false,
          fitnessLevel: u.profile?.fitnessLevel ?? null,
          sharedZones: sharedZones.map((z) => z.name),
        };
      })
      .sort((a, b) => b.sharedZones.length - a.sharedZones.length)
      .slice(0, 12);

    return NextResponse.json(ranked);
  } catch (error) {
    console.error("User suggestions error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
