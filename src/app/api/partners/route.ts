import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/partners — my training partners (accepted) + pending requests
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const userId = session.user.id;

    const partnerships = await prisma.trainingPartner.findMany({
      where: {
        OR: [{ user1Id: userId }, { user2Id: userId }],
      },
      include: {
        user1: { select: { id: true, name: true, image: true, profile: { select: { level: true, rank: { select: { name: true } } } } } },
        user2: { select: { id: true, name: true, image: true, profile: { select: { level: true, rank: { select: { name: true } } } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = partnerships.map((p) => {
      const partner = p.user1Id === userId ? p.user2 : p.user1;
      const isInitiator = p.user1Id === userId;
      return {
        id: p.id,
        status: p.status,
        isInitiator,
        createdAt: p.createdAt,
        partner: {
          id: partner.id,
          name: partner.name,
          image: partner.image,
          level: partner.profile?.level ?? 1,
          rank: partner.profile?.rank?.name ?? "Bronze",
        },
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Partners GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/partners — send a partner request
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { userId: targetId } = await req.json();
    if (!targetId) return new NextResponse("userId required", { status: 400 });
    if (targetId === session.user.id) return new NextResponse("Cannot partner with yourself", { status: 400 });

    const userId = session.user.id;

    // Check if partnership already exists (either direction)
    const existing = await prisma.trainingPartner.findFirst({
      where: {
        OR: [
          { user1Id: userId, user2Id: targetId },
          { user1Id: targetId, user2Id: userId },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(existing, { status: 200 });
    }

    const partner = await prisma.trainingPartner.create({
      data: { user1Id: userId, user2Id: targetId, status: "PENDING" },
    });

    return NextResponse.json(partner, { status: 201 });
  } catch (error) {
    console.error("Partners POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
