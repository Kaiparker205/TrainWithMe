import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const reviews = await (prisma as any).coachReview.findMany({
      where: { coachId: id },
      orderBy: { createdAt: "desc" },
      include: {
        reviewer: {
          select: {
            name: true,
            image: true,
          }
        }
      }
    });

    return NextResponse.json(reviews);
  } catch (error) {
    console.error("Coach reviews GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
