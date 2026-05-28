import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: { include: { rank: true } },
        _count: {
          select: { follows: true, followedBy: true, posts: true },
        },
      },
    });

    if (!user) return new NextResponse("Not found", { status: 404 });

    return NextResponse.json({
      id: user.id,
      name: user.profile?.name ?? user.name,
      avatarUrl: user.profile?.avatarUrl ?? user.image,
      bio: user.profile?.bio,
      level: user.profile?.level ?? 1,
      rank: user.profile?.rank?.name ?? null,
      fitnessLevel: user.profile?.fitnessLevel,
      isCoach: user.profile?.isCoach ?? false,
      isVip: user.profile?.isVip ?? false,
      isVerified: user.profile?.isVerified ?? false,
      followersCount: user._count.followedBy,
      followingCount: user._count.follows,
      postsCount: user._count.posts,
    });
  } catch (error) {
    console.error("User GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
