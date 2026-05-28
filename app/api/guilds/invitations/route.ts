import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/guilds/invitations — current user's pending invitations
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const invitations = await (prisma as any).guildInvitation.findMany({
      where: { userId: session.user.id, status: "PENDING" },
      include: {
        guild: { select: { id: true, name: true, description: true, logoUrl: true, _count: { select: { members: true } } } },
        invitedBy: { select: { id: true, name: true, image: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(invitations);
  } catch (error) {
    console.error("Guild invitations GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST /api/guilds/invitations — send invitation to a user
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { guildId, userId } = await req.json();
    if (!guildId || !userId) return new NextResponse("guildId and userId required", { status: 400 });

    // Verify sender is LEADER or OFFICER in this guild
    const senderMembership = await prisma.guildMember.findFirst({
      where: { guildId, userId: session.user.id },
    });
    if (!senderMembership || !["LEADER", "OFFICER"].includes(senderMembership.role.toUpperCase())) {
      return new NextResponse("Only leaders and officers can send invitations", { status: 403 });
    }

    // Check invitee is not already a member
    const alreadyMember = await prisma.guildMember.findFirst({ where: { guildId, userId } });
    if (alreadyMember) return new NextResponse("User is already a guild member", { status: 409 });

    // Check invitee is not already in another guild
    const otherMembership = await prisma.guildMember.findFirst({ where: { userId } });
    if (otherMembership) return new NextResponse("User is already in a guild", { status: 409 });

    // Upsert: replace DECLINED invitation with a fresh PENDING one
    const invitation = await (prisma as any).guildInvitation.upsert({
      where: { guildId_userId: { guildId, userId } },
      create: { guildId, userId, invitedById: session.user.id, status: "PENDING" },
      update: { invitedById: session.user.id, status: "PENDING", createdAt: new Date() },
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
    });

    return NextResponse.json(invitation);
  } catch (error) {
    console.error("Guild invitation POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
