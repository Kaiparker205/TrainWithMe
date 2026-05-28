import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Check if user is ADMIN or SUPER_ADMIN
    const userRole = await prisma.userRole.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ["ADMIN", "SUPER_ADMIN"] },
      },
    });

    if (!userRole) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const [zones, events, locations] = await Promise.all([
      prisma.sportZone.findMany({
        where: {
          latitude: { not: null },
          longitude: { not: null },
        },
        select: {
          id: true,
          name: true,
          category: true,
          latitude: true,
          longitude: true,
          address: true,
          _count: { select: { members: true } },
        },
      }),
      prisma.guildEvent.findMany({
        where: {
          latitude: { not: null },
          longitude: { not: null },
        },
        include: {
          guild: { select: { name: true } },
        },
      }),
      prisma.trainingLocation.findMany(),
    ]);

    // Format data for the Map and Charts
    const mapData = {
      zones: zones.map(z => ({
        ...z,
        memberCount: z._count.members,
      })),
      events: events.map(e => ({
        ...e,
        startTime: e.startTime.toISOString(),
      })),
      locations: locations.map(l => ({
        ...l,
      })),
    };

    const stats = {
      zoneCount: zones.length,
      eventCount: events.length,
      locationCount: locations.length,
      distribution: [
        { name: "Sport Zones", value: zones.length, color: "#f59e0b" },
        { name: "Events", value: events.length, color: "#ef4444" },
        { name: "Training Locations", value: locations.length, color: "#22c55e" },
      ],
    };

    return NextResponse.json({ mapData, stats });
  } catch (error) {
    console.error("[ADMIN_GEODATA_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
