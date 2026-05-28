import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

type Params = { params: Promise<{ id: string }> };

// GET — check if current user follows this user, plus counts
export async function GET(_req: Request, { params }: Params) {
  try {
    const { id } = await params;
    const session = await auth();

    const [followersCount, followingCount, isFollowing] = await Promise.all([
      prisma.userFollow.count({ where: { followingId: id } }),
      prisma.userFollow.count({ where: { followerId: id } }),
      session?.user?.id
        ? prisma.userFollow.findUnique({
            where: { followerId_followingId: { followerId: session.user.id, followingId: id } },
          })
        : null,
    ]);

    return NextResponse.json({ followersCount, followingCount, isFollowing: !!isFollowing });
  } catch (error) {
    console.error("Follow GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// POST — toggle follow/unfollow
export async function POST(_req: Request, { params }: Params) {
  try {
    const { id: targetId } = await params;
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const me = session.user.id;
    if (me === targetId) return new NextResponse("Cannot follow yourself", { status: 400 });

    const existing = await prisma.userFollow.findUnique({
      where: { followerId_followingId: { followerId: me, followingId: targetId } },
    });

    if (existing) {
      await prisma.userFollow.delete({ where: { id: existing.id } });
      return NextResponse.json({ isFollowing: false });
    } else {
      await prisma.userFollow.create({ data: { followerId: me, followingId: targetId } });
      return NextResponse.json({ isFollowing: true });
    }
  } catch (error) {
    console.error("Follow POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
