import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { requirePageRole } from "@/lib/requirePageRole";

// DELETE /api/posts/[id] — author can delete their own post;
// otherwise requires the /admin/content page grant (or SUPER_ADMIN)
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;
    const post = await prisma.communityPost.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    if (post.userId !== session.user.id) {
      const guard = await requirePageRole("/admin/content");
      if (guard.error) return guard.error;
    }

    // Likes and comments cascade via the schema
    await prisma.communityPost.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[POSTS_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
