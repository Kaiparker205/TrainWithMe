import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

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

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();

    const avatar = await (prisma as any).userAvatar.upsert({
      where: { userId: session.user.id },
      update: {
        settings: body,
      },
      create: {
        userId: session.user.id,
        settings: body,
      }
    });

    return NextResponse.json(avatar);
  } catch (error) {
    console.error("Avatar PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
