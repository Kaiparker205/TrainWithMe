import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

// Max distance (km) a user can be from the zone to participate
const MAX_DISTANCE_KM = 0.5;

// Haversine distance in km between two lat/lng points
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { qrCode, latitude, longitude } = await req.json();

    if (!qrCode || typeof qrCode !== "string") {
      return NextResponse.json({ error: "QR code is required" }, { status: 400 });
    }
    if (typeof latitude !== "number" || typeof longitude !== "number") {
      return NextResponse.json({ error: "Your location is required to participate" }, { status: 400 });
    }

    const zone = await prisma.sportZone.findUnique({ where: { qrCode } });
    if (!zone) {
      return NextResponse.json({ error: "Invalid QR code" }, { status: 404 });
    }

    const now = new Date();
    if (zone.startDate && now < zone.startDate) {
      return NextResponse.json({ error: "This zone has not started yet" }, { status: 400 });
    }
    if (zone.endDate && now > zone.endDate) {
      return NextResponse.json({ error: "This zone has already ended" }, { status: 400 });
    }

    if (zone.latitude == null || zone.longitude == null) {
      return NextResponse.json({ error: "This zone has no location set" }, { status: 400 });
    }

    const dist = distanceKm(latitude, longitude, zone.latitude, zone.longitude);
    if (dist > MAX_DISTANCE_KM) {
      return NextResponse.json(
        { error: `You must be at the zone location to participate (you are ${dist.toFixed(1)} km away)` },
        { status: 400 }
      );
    }

    if (zone.creatorId === session.user.id) {
      return NextResponse.json({ error: "Zone creators cannot participate in their own zone" }, { status: 400 });
    }

    const participant = await prisma.zoneParticipant.upsert({
      where: { zoneId_userId: { zoneId: zone.id, userId: session.user.id } },
      update: {},
      create: { zoneId: zone.id, userId: session.user.id },
    });

    return NextResponse.json({ ...participant, zoneId: zone.id, zoneName: zone.name });
  } catch (error) {
    console.error("Zone scan POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
