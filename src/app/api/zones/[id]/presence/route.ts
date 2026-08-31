import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// How long since the last heartbeat before someone is considered to have left the zone
const PRESENCE_WINDOW_MS = 30_000;

// GET /api/zones/[id]/presence — users currently active in the zone
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id: zoneId } = await params;
    const since = new Date(Date.now() - PRESENCE_WINDOW_MS);

    const activeMembers = await prisma.zoneMember.findMany({
      where: { zoneId, lastActiveAt: { gte: since } },
      include: { user: { include: { profile: true, avatar: true } } },
    });

    const players = activeMembers.map((m) => ({
      userId: m.userId,
      name: m.user.profile?.name ?? m.user.name ?? "Athlete",
      avatarUrl: m.user.profile?.avatarUrl ?? null,
      skin: (m.user.avatar?.settings as { skin?: string } | null)?.skin ?? "classic",
      lastActiveAt: m.lastActiveAt,
    }));

    return NextResponse.json(players);
  } catch (error) {
    console.error("Zone presence GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/zones/[id]/presence — heartbeat: mark the current user as active in the zone
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id: zoneId } = await params;

    const membership = await prisma.zoneMember.findUnique({
      where: { userId_zoneId: { userId: session.user.id, zoneId } },
    });
    if (!membership) return new NextResponse("Join the zone first", { status: 403 });

    await prisma.zoneMember.update({
      where: { userId_zoneId: { userId: session.user.id, zoneId } },
      data: { lastActiveAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Zone presence POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
