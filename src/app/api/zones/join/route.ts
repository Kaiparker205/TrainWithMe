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
    const { zoneId } = body;

    const member = await prisma.zoneMember.create({
      data: {
        zoneId,
        userId: session.user.id,
      },
    });

    return NextResponse.json(member);
  } catch (error) {
    console.error("Zone Join error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
