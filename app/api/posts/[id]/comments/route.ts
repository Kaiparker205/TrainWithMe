import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const comments = await prisma.postComment.findMany({
      where: { postId: id },
      include: {
        user: {
          include: { profile: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const results = comments.map((c) => ({
      id: c.id,
      content: c.content,
      created_at: c.createdAt.toISOString(),
      profiles: c.user?.profile
        ? {
            full_name: c.user.profile.name,
            avatar_url: c.user.profile.avatarUrl,
          }
        : null,
    }));

    return NextResponse.json(results);
  } catch (error) {
    console.error("Comments GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { content } = body;

    const comment = await prisma.$transaction(async (tx) => {
      const userId = session.user!.id!;
      const newComment = await tx.postComment.create({
        data: {
          postId: id,
          userId,
          content,
        },
      });

      // Award XP
      await tx.profile.update({
        where: { userId },
        data: { xp: { increment: 5 } }
      });

      return newComment;
    });

    return NextResponse.json(comment);
  } catch (error) {
    console.error("Comment POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
