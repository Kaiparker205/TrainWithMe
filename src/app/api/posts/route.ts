import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const IMAGE_EXTS = ["jpg", "jpeg", "jfif", "png", "webp", "gif"];
const VIDEO_EXTS = ["mp4", "webm", "mov", "quicktime"];

function extractImageUrls(mediaUrls: unknown): string[] {
  if (!Array.isArray(mediaUrls)) return [];
  return mediaUrls.filter((url): url is string => {
    if (typeof url !== "string") return false;
    return IMAGE_EXTS.includes(url.split(".").pop()?.toLowerCase() ?? "");
  });
}

function extractMediaUrl(mediaUrls: unknown, type: "video"): string | null {
  if (!Array.isArray(mediaUrls)) return null;
  for (const url of mediaUrls) {
    if (typeof url !== "string") continue;
    const ext = url.split(".").pop()?.toLowerCase() ?? "";
    if (VIDEO_EXTS.includes(ext)) return url;
  }
  return null;
}

export async function GET(req: Request) {
  try {
    const session = await auth();
    const { searchParams } = new URL(req.url);
    const zoneId     = searchParams.get("zoneId");
    const guildId    = searchParams.get("guildId");
    const following  = searchParams.get("following") === "true";

    let where: Record<string, unknown> = {};

    if (guildId) {
      where = { guildId };
    } else if (zoneId) {
      where = { zoneId };
    } else if (following && session?.user?.id) {
      // Posts from users the current user follows
      const follows = await prisma.userFollow.findMany({
        where: { followerId: session.user.id },
        select: { followingId: true },
      });
      const followingIds = follows.map((f) => f.followingId);
      where = { userId: { in: followingIds } };
    }
    // else: no filter → global feed

    // Rejected posts are hidden from every feed (moderated at /admin/moderation)
    where.moderationStatus = { not: "rejected" };

    const posts = await prisma.communityPost.findMany({
      where,
      include: {
        user: { include: { profile: { include: { rank: true } } } },
        _count: { select: { likes: true, comments: true } },
        likes: session?.user?.id
          ? { where: { userId: session.user.id }, take: 1 }
          : false,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const results = posts.map((post) => ({
      id: post.id,
      content: post.content,
      created_at: post.createdAt.toISOString(),
      zone_id: post.zoneId,
      guild_id: post.guildId,
      likes_count: post._count.likes,
      comments_count: post._count.comments,
      user_has_liked: Array.isArray(post.likes) && post.likes.length > 0,
      image_urls: extractImageUrls(post.mediaUrls),
      video_url: extractMediaUrl(post.mediaUrls, "video"),
      author_id: post.userId,
      profiles: post.user?.profile
        ? {
            full_name: post.user.profile.name,
            avatar_url: post.user.profile.avatarUrl,
            level: post.user.profile.level,
            rank: post.user.profile.rank?.name ?? null,
          }
        : null,
    }));

    return NextResponse.json(results);
  } catch (error) {
    console.error("Posts GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const content: string  = body.content ?? "";
    const zoneId           = body.zoneId ?? body.zone_id ?? null;
    const guildId          = body.guildId || body.guild_id || null;
    const mediaUrls        = Array.isArray(body.mediaUrls) ? body.mediaUrls : [];
    const userId           = session.user.id!;

    if (!content.trim() && mediaUrls.length === 0) {
      return new NextResponse("Content or media is required", { status: 400 });
    }

    const post = await prisma.$transaction(async (tx) => {
      const newPost = await tx.communityPost.create({
        data: { userId, zoneId, guildId, content, mediaUrls },
      });
      await tx.profile.update({
        where: { userId },
        data: { xp: { increment: 10 } },
      });
      return newPost;
    });

    return NextResponse.json({ id: post.id });
  } catch (error) {
    console.error("Post POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
