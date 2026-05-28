import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const zoneId = searchParams.get("zoneId");

    if (!zoneId) {
      return new NextResponse("Zone ID required", { status: 400 });
    }

    const members = await prisma.zoneMember.findMany({
      where: { zoneId },
      include: {
        user: {
          include: {
            profile: {
              include: { rank: true }
            }
          }
        }
      },
      orderBy: { joinedAt: "desc" },
      take: 50,
    });

    return NextResponse.json(members);
  } catch (error) {
    console.error("Zone Members GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
