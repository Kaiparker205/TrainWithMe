import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

// Generate unique QR code for zone
function generateQRCode(zoneId: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `ZONE_${zoneId}_${timestamp}_${random}`;
}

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
          select: { members: true, participants: true }
        }
      },
      orderBy: { name: "asc" },
    });

    // Map _count to UI-friendly field names
    const formattedZones = zones.map(z => ({
      ...z,
      member_count: z._count.members,
      participant_count: z._count.participants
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
    const { name, description, icon, category, latitude, longitude, address, startDate, endDate, trainingArea } = json;

    if (!name) {
      return new NextResponse("Name is required", { status: 400 });
    }

    if (!latitude || !longitude) {
      return new NextResponse("Location is required", { status: 400 });
    }

    if (!startDate || !endDate) {
      return new NextResponse("Start and end dates are required", { status: 400 });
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
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        trainingArea: trainingArea || null,
        qrCode: null, // Will be generated after creation
        creatorId: session.user.id,
      },
    });

    // Generate QR code after zone is created
    const qrCode = generateQRCode(zone.id);
    const updatedZone = await prisma.sportZone.update({
      where: { id: zone.id },
      data: { qrCode }
    });

    return NextResponse.json(updatedZone);
  } catch (error) {
    console.error("Zones POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
