import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { SYSTEM_AVATARS } from "@/constants/avatars";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { avatarId } = await req.json();
    const avatar = SYSTEM_AVATARS.find((a) => a.id === avatarId);
    if (!avatar) {
      return new NextResponse("Unknown avatar", { status: 400 });
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
    });
    if (!profile) {
      return new NextResponse("Profile not found", { status: 404 });
    }

    if (profile.level < avatar.requiredLevel) {
      return new NextResponse(
        `This avatar unlocks at level ${avatar.requiredLevel}`,
        { status: 403 }
      );
    }

    const updated = await prisma.profile.update({
      where: { userId: session.user.id },
      data: { avatarUrl: avatar.url },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Avatar select error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
