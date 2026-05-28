import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const session = await auth();

    const posts = await prisma.communityPost.findMany({
      where: { userId: id },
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
    console.error("User posts GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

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
