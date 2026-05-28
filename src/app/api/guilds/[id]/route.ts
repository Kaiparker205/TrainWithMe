import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

// PATCH /api/guilds/[id] — update guild name / description (leader only)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;

    const membership = await prisma.guildMember.findFirst({
      where: { guildId: id, userId: session.user.id },
    });
    if (!membership || membership.role.toUpperCase() !== "LEADER") {
      return new NextResponse("Only the guild leader can edit settings", { status: 403 });
    }

    const { name, description, logoUrl } = await req.json();

    const guild = await prisma.guild.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(logoUrl !== undefined && { logoUrl }),
      },
    });

    return NextResponse.json(guild);
  } catch (error) {
    console.error("Guild PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// DELETE /api/guilds/[id] — disband guild (leader only)
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;

    const membership = await prisma.guildMember.findFirst({
      where: { guildId: id, userId: session.user.id },
    });
    if (!membership || membership.role.toUpperCase() !== "LEADER") {
      return new NextResponse("Only the guild leader can disband the guild", { status: 403 });
    }

    await prisma.guild.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Guild DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
