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

    await prisma.zoneMember.delete({
      where: {
        userId_zoneId: {
          userId: session.user.id,
          zoneId,
        },
      },
    });

    return new NextResponse("Left Zone", { status: 200 });
  } catch (error) {
    console.error("Zone Leave error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
