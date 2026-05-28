import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return new NextResponse("ID is required", { status: 400 });
    }

    const coach = await (prisma as any).profile.findUnique({
      where: { userId: id },
      include: {
        user: {
          select: {
            name: true,
            image: true,
            email: true,
          }
        },
        rank: true,
      }
    });

    if (!coach || !coach.isCoach) {
      return new NextResponse("Coach not found", { status: 404 });
    }

    const formattedCoach = {
      id: coach.id,
      userId: coach.userId,
      name: coach.name || coach.user.name,
      avatarUrl: coach.avatarUrl || coach.user.image,
      bio: coach.bio,
      location: coach.location,
      isVip: coach.isVip,
      isVerified: coach.isVerified,
      yearsExperience: coach.yearsExperience,
      hourlyRate: coach.hourlyRate,
      specialties: coach.specialties,
      rating: coach.rating,
      totalReviews: coach.totalReviews,
      rank: coach.rank?.name,
    };

    return NextResponse.json(formattedCoach);
  } catch (error) {
    console.error("Coach GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
