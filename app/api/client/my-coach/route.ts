import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const coachClient = await (prisma as any).coachClient.findFirst({
      where: { clientId: session.user.id, status: "ACTIVE" },
      include: {
        coach: { select: { id: true, name: true, email: true, image: true } },
        plan: {
          include: {
            exercises: { orderBy: [{ dayOfWeek: "asc" }, { order: "asc" }] },
          },
        },
        nutritionPlan: {
          include: {
            meals: { orderBy: [{ dayOfWeek: "asc" }, { order: "asc" }] },
          },
        },
      },
    });

    if (!coachClient) return NextResponse.json(null);

    // Also grab the coach's public profile for bio / avatar / specialties
    const coachProfile = await prisma.profile.findFirst({
      where: { userId: coachClient.coachId },
      select: {
        bio: true,
        avatarUrl: true,
        isVerified: true,
        isVip: true,
        specialties: true,
        yearsExperience: true,
        hourlyRate: true,
        location: true,
      },
    }).catch(() => null);

    return NextResponse.json({ ...coachClient, coachProfile });
  } catch (error) {
    console.error("my-coach GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
