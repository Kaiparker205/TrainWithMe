import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { BODY_TYPE_UNLOCKS, ANIMATION_UNLOCKS, SKIN_UNLOCKS } from "@/constants/avatars";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const avatar = await (prisma as any).userAvatar.upsert({
      where: { userId: session.user.id },
      update: {},
      create: {
        userId: session.user.id,
        settings: {
          skin_tone: "#E0AC69",
          hair_color: "#4B2C20",
          body_type: "athletic"
        }
      }
    });

    // Map DB settings to the format expected by the 3D components
    const settings = (avatar.settings as any) || {};

    return NextResponse.json({
      skin_tone: settings.skin_tone || "#E0AC69",
      hair_color: settings.hair_color || "#4B2C20",
      body_type: settings.body_type || "athletic",
      animation: settings.animation || "Standing",
      skin: settings.skin || "classic",
      equipped_items: {
        shirt_color: settings.shirt_color || "#3b82f6",
        pants_color: settings.pants_color || "#1f2937",
        shoes_color: settings.shoes_color || "#000000",
      }
    });
  } catch (error) {
    console.error("Avatar GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

async function saveAvatarSettings(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const body = await req.json();

  // Enforce level-gated options server-side
  if (body?.body_type || body?.animation || body?.skin) {
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
    });
    const level = profile?.level ?? 1;

    if (body?.body_type) {
      const requiredLevel = BODY_TYPE_UNLOCKS[body.body_type];
      if (requiredLevel === undefined) {
        return new NextResponse("Unknown body type", { status: 400 });
      }
      if (level < requiredLevel) {
        return new NextResponse(`This body type unlocks at level ${requiredLevel}`, { status: 403 });
      }
    }

    if (body?.animation) {
      const requiredLevel = ANIMATION_UNLOCKS[body.animation];
      if (requiredLevel === undefined) {
        return new NextResponse("Unknown move", { status: 400 });
      }
      if (level < requiredLevel) {
        return new NextResponse(`This move unlocks at level ${requiredLevel}`, { status: 403 });
      }
    }

    if (body?.skin) {
      const requiredLevel = SKIN_UNLOCKS[body.skin];
      if (requiredLevel === undefined) {
        return new NextResponse("Unknown skin", { status: 400 });
      }
      if (level < requiredLevel) {
        return new NextResponse(`This skin unlocks at level ${requiredLevel}`, { status: 403 });
      }
    }
  }

  // Merge with existing settings so partial updates don't erase other options
  const existing = await (prisma as any).userAvatar.findUnique({
    where: { userId: session.user.id },
  });
  const settings = { ...((existing?.settings as object) ?? {}), ...body };

  const avatar = await (prisma as any).userAvatar.upsert({
    where: { userId: session.user.id },
    update: {
      settings,
    },
    create: {
      userId: session.user.id,
      settings,
    }
  });

  return NextResponse.json(avatar);
}

export async function PATCH(req: Request) {
  try {
    return await saveAvatarSettings(req);
  } catch (error) {
    console.error("Avatar PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    return await saveAvatarSettings(req);
  } catch (error) {
    console.error("Avatar POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
