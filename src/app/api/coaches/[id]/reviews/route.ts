import { NextResponse } from "next/server";
import { auth } from "@/auth";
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

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const { rating, comment } = await req.json();

    const parsedRating = Number(rating);
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return new NextResponse("Rating must be between 1 and 5", { status: 400 });
    }
    if (id === session.user.id) {
      return new NextResponse("You cannot review yourself", { status: 400 });
    }

    const coach = await prisma.user.findUnique({ where: { id } });
    if (!coach) return new NextResponse("Coach not found", { status: 404 });

    const review = await (prisma as any).coachReview.create({
      data: {
        coachId: id,
        reviewerId: session.user.id,
        rating: parsedRating,
        comment: comment?.trim() || null,
      },
      include: {
        reviewer: {
          select: {
            name: true,
            image: true,
          }
        }
      }
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("Coach reviews POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
