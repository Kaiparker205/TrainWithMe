import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// PATCH /api/guilds/invitations/[id] — accept or decline
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const { status } = await req.json(); // "ACCEPTED" | "DECLINED"

    if (!["ACCEPTED", "DECLINED"].includes(status)) {
      return new NextResponse("status must be ACCEPTED or DECLINED", { status: 400 });
    }

    const invitation = await (prisma as any).guildInvitation.findFirst({
      where: { id, userId: session.user.id, status: "PENDING" },
    });
    if (!invitation) return new NextResponse("Invitation not found", { status: 404 });

    if (status === "ACCEPTED") {
      // Check user is not already in a guild
      const existing = await prisma.guildMember.findFirst({ where: { userId: session.user.id } });
      if (existing) {
        return new NextResponse("You are already in a guild. Leave it first.", { status: 409 });
      }

      await prisma.$transaction([
        (prisma as any).guildInvitation.update({ where: { id }, data: { status: "ACCEPTED" } }),
        prisma.guildMember.create({ data: { guildId: invitation.guildId, userId: session.user.id, role: "MEMBER" } }),
      ]);
    } else {
      await (prisma as any).guildInvitation.update({ where: { id }, data: { status: "DECLINED" } });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Guild invitation PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
