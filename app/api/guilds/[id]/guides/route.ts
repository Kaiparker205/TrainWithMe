import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    const { id: guildId } = await params;
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const guides = await prisma.guildGuide.findMany({
      where: { guildId },
      include: {
        author: { include: { profile: true } },
        _count: { select: { comments: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      guides.map((g: typeof guides[number]) => ({
        id: g.id,
        title: g.title,
        content: g.content,
        created_at: g.createdAt.toISOString(),
        comments_count: g._count.comments,
        author: {
          id: g.author.id,
          name: g.author.profile?.name ?? g.author.name ?? "Unknown",
          avatar_url: g.author.profile?.avatarUrl ?? g.author.image ?? null,
        },
      }))
    );
  } catch (error) {
    console.error("Guild guides GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request, { params }: Params) {
  try {
    const { id: guildId } = await params;
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    // Must be a guild member
    const membership = await prisma.guildMember.findUnique({
      where: { guildId_userId: { guildId, userId: session.user.id } },
    });
    if (!membership) return new NextResponse("Not a member", { status: 403 });

    const { title, content } = await req.json();
    if (!title?.trim()) return new NextResponse("Title is required", { status: 400 });
    if (!content?.trim()) return new NextResponse("Content is required", { status: 400 });

    const guide = await prisma.guildGuide.create({
      data: { guildId, authorId: session.user.id, title: title.trim(), content: content.trim() },
    });

    return NextResponse.json({ id: guide.id }, { status: 201 });
  } catch (error) {
    console.error("Guild guides POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
