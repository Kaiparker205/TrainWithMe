import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return new NextResponse("ID is required", { status: 400 });
    }

    let zone = await (prisma as any).sportZone.findUnique({
      where: { id },
      include: {
        _count: {
          select: { members: true }
        }
      }
    });

    if (!zone) {
      return new NextResponse("Zone not found", { status: 404 });
    }

    // Older zones may predate QR generation — create one on demand
    if (!zone.qrCode) {
      const qrCode = `ZONE_${zone.id}_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      zone = await (prisma as any).sportZone.update({
        where: { id },
        data: { qrCode },
        include: { _count: { select: { members: true } } },
      });
    }

    const formattedZone = {
      ...zone,
      member_count: zone._count.members,
    };

    return NextResponse.json(formattedZone);
  } catch (error) {
    console.error("Zone GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const json = await req.json();
    const { name, description, iconUrl, category, latitude, longitude, address, trainingArea, startDate, endDate } = json;

    if (!id) {
      return new NextResponse("ID is required", { status: 400 });
    }

    const existing = await prisma.sportZone.findUnique({ where: { id } });
    if (!existing) {
      return new NextResponse("Zone not found", { status: 404 });
    }
    if (existing.creatorId !== session.user.id) {
      return NextResponse.json({ error: "Only the zone creator can edit this zone" }, { status: 403 });
    }

    const zone = await (prisma as any).sportZone.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(iconUrl !== undefined && { iconUrl }),
        ...(category !== undefined && { category }),
        ...(latitude !== undefined && { latitude }),
        ...(longitude !== undefined && { longitude }),
        ...(address !== undefined && { address }),
        ...(trainingArea !== undefined && { trainingArea }),
        ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      },
    });

    return NextResponse.json(zone);
  } catch (error) {
    console.error("Zone PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    if (!id) {
      return new NextResponse("ID is required", { status: 400 });
    }

    const existing = await prisma.sportZone.findUnique({ where: { id } });
    if (!existing) {
      return new NextResponse("Zone not found", { status: 404 });
    }
    if (existing.creatorId !== session.user.id) {
      return NextResponse.json({ error: "Only the zone creator can delete this zone" }, { status: 403 });
    }

    const zone = await (prisma as any).sportZone.delete({
      where: { id },
    });

    return NextResponse.json(zone);
  } catch (error) {
    console.error("Zone DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
