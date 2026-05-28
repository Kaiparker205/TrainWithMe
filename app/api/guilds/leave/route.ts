import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { guildId } = body;

    await prisma.guildMember.delete({
      where: {
        guildId_userId: {
          guildId,
          userId: session.user.id,
        },
      },
    });

    return new NextResponse("Left Guild", { status: 200 });
  } catch (error) {
    console.error("Guild Leave error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
