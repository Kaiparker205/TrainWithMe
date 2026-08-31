import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/requirePageRole";

// GET /api/admin/moderation/posts — all posts (including rejected) with
// moderation status, for the moderation dashboard
export async function GET() {
  try {
    const guard = await requirePageRole("/admin/moderation");
    if (guard.error) return guard.error;

    const posts = await prisma.communityPost.findMany({
      include: {
        user: { include: { profile: true } },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json(
      posts.map((post) => ({
        id: post.id,
        content: post.content,
        moderation_status: post.moderationStatus,
        created_at: post.createdAt.toISOString(),
        likes_count: post._count.likes,
        comments_count: post._count.comments,
        profiles: post.user?.profile
          ? {
              full_name: post.user.profile.name,
              avatar_url: post.user.profile.avatarUrl,
            }
          : null,
      }))
    );
  } catch (error) {
    console.error("[ADMIN_MODERATION_POSTS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
