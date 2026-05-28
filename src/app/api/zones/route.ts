import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const categoryQuery = searchParams.get("category");

    const zones = await prisma.sportZone.findMany({
      where: categoryQuery ? {
        OR: [
          { category: categoryQuery },
          { name: { contains: categoryQuery } }
        ]
      } : {},
      include: {
        _count: {
          select: { members: true }
        }
      },
      orderBy: { name: "asc" },
    });

    // Map _count.members to member_count for UI consistency
    const formattedZones = zones.map(z => ({
      ...z,
      member_count: z._count.members
    }));

    return NextResponse.json(formattedZones);
  } catch (error) {
    console.error("Zones GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const json = await req.json();
    const { name, description, icon, category, latitude, longitude, address } = json;

    if (!name) {
      return new NextResponse("Name is required", { status: 400 });
    }

    const zone = await prisma.sportZone.create({
      data: {
        name,
        description,
        category,
        iconUrl: icon,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
        address: address || null,
        creatorId: session.user.id,
      },
    });

    return NextResponse.json(zone);
  } catch (error) {
    console.error("Zones POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
