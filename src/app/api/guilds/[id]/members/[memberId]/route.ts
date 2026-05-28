import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

type Params = { params: Promise<{ id: string; memberId: string }> };

// PATCH /api/guilds/[id]/members/[memberId] — change role (leader only)
export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id: guildId, memberId } = await params;
    const { role } = await req.json(); // "OFFICER" | "MEMBER"

    if (!["OFFICER", "MEMBER"].includes(role)) {
      return new NextResponse("role must be OFFICER or MEMBER", { status: 400 });
    }

    const myMembership = await prisma.guildMember.findFirst({
      where: { guildId, userId: session.user.id },
    });
    if (!myMembership || myMembership.role.toUpperCase() !== "LEADER") {
      return new NextResponse("Only the leader can change roles", { status: 403 });
    }

    const target = await prisma.guildMember.findFirst({
      where: { id: memberId, guildId },
    });
    if (!target) return new NextResponse("Member not found", { status: 404 });
    if (target.role.toUpperCase() === "LEADER") {
      return new NextResponse("Cannot change the leader's role", { status: 400 });
    }

    const updated = await prisma.guildMember.update({
      where: { id: memberId },
      data: { role },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Member PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE /api/guilds/[id]/members/[memberId] — kick member
export async function DELETE(_req: Request, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id: guildId, memberId } = await params;

    const myMembership = await prisma.guildMember.findFirst({
      where: { guildId, userId: session.user.id },
    });
    if (!myMembership) return new NextResponse("Not in this guild", { status: 403 });

    const myRole = myMembership.role.toUpperCase();
    if (!["LEADER", "OFFICER"].includes(myRole)) {
      return new NextResponse("Only leaders and officers can kick members", { status: 403 });
    }

    const target = await prisma.guildMember.findFirst({ where: { id: memberId, guildId } });
    if (!target) return new NextResponse("Member not found", { status: 404 });

    // Officers can only kick regular members, not other officers / leader
    const targetRole = target.role.toUpperCase();
    if (myRole === "OFFICER" && targetRole !== "MEMBER") {
      return new NextResponse("Officers can only kick regular members", { status: 403 });
    }
    if (targetRole === "LEADER") {
      return new NextResponse("Cannot kick the guild leader", { status: 400 });
    }

    await prisma.guildMember.delete({ where: { id: memberId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Member DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
