import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const zoneId = searchParams.get("zoneId");

    if (!zoneId) {
      return new NextResponse("Zone ID required", { status: 400 });
    }

    const membership = await prisma.zoneMember.findUnique({
      where: {
        userId_zoneId: {
          userId: session.user.id,
          zoneId,
        },
      },
    });

    return NextResponse.json(!!membership);
  } catch (error) {
    console.error("Zone Membership GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
