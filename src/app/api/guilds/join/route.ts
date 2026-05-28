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

    const member = await prisma.guildMember.create({
      data: {
        guildId,
        userId: session.user.id,
        role: "MEMBER",
      },
    });

    return NextResponse.json(member);
  } catch (error) {
    console.error("Guild Join error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
