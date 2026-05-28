import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

type Params = { params: Promise<{ id: string; guideId: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    const { id: guildId, guideId } = await params;
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    // Verify guide belongs to guild
    const guide = await prisma.guildGuide.findFirst({ where: { id: guideId, guildId } });
    if (!guide) return new NextResponse("Not Found", { status: 404 });

    const comments = await prisma.guildGuideComment.findMany({
      where: { guideId },
      include: { user: { include: { profile: true } } },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(
      comments.map((c: typeof comments[number]) => ({
        id: c.id,
        content: c.content,
        created_at: c.createdAt.toISOString(),
        author: {
          id: c.user.id,
          name: c.user.profile?.name ?? c.user.name ?? "Unknown",
          avatar_url: c.user.profile?.avatarUrl ?? c.user.image ?? null,
        },
      }))
    );
  } catch (error) {
    console.error("Guide comments GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request, { params }: Params) {
  try {
    const { id: guildId, guideId } = await params;
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    // Must be a guild member
    const membership = await prisma.guildMember.findUnique({
      where: { guildId_userId: { guildId, userId: session.user.id } },
    });
    if (!membership) return new NextResponse("Not a member", { status: 403 });

    const guide = await prisma.guildGuide.findFirst({ where: { id: guideId, guildId } });
    if (!guide) return new NextResponse("Not Found", { status: 404 });

    const { content } = await req.json();
    if (!content?.trim()) return new NextResponse("Content is required", { status: 400 });

    const comment = await prisma.guildGuideComment.create({
      data: { guideId, userId: session.user.id, content: content.trim() },
    });

    return NextResponse.json({ id: comment.id }, { status: 201 });
  } catch (error) {
    console.error("Guide comments POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
