import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// POST /api/zones/invite — invite a training partner to join a zone
// Body: { zoneId, partnerId }
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { zoneId, partnerId } = await req.json();
    if (!zoneId || !partnerId) return new NextResponse("zoneId and partnerId required", { status: 400 });

    // Verify they are accepted training partners
    const partnership = await prisma.trainingPartner.findFirst({
      where: {
        status: "ACCEPTED",
        OR: [
          { user1Id: session.user.id, user2Id: partnerId },
          { user1Id: partnerId, user2Id: session.user.id },
        ],
      },
    });
    if (!partnership) return new NextResponse("Not a training partner", { status: 403 });

    // Verify zone exists
    const zone = await prisma.sportZone.findUnique({ where: { id: zoneId } });
    if (!zone) return new NextResponse("Zone not found", { status: 404 });

    // Add partner to zone (upsert so it's idempotent)
    const membership = await prisma.zoneMember.upsert({
      where: { userId_zoneId: { userId: partnerId, zoneId } },
      create: { userId: partnerId, zoneId },
      update: {},
    });

    return NextResponse.json({ success: true, membership });
  } catch (error) {
    console.error("Zone invite POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
