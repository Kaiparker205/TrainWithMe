import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    const coachProfiles = await prisma.profile.findMany({
      where: { isCoach: true },
      include: {
        user: {
          include: {
            coachReviews: true,   // reviews received as a coach
            coachAthletes: true,  // clients this user coaches
          },
        },
      },
    });

    const coachStats = coachProfiles
      .map((profile) => {
        const reviews = profile.user.coachReviews;
        const avgRating = reviews.length > 0
          ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
          : 0;

        return {
          userId: profile.userId,
          name: profile.name || "Coach",
          avatar: profile.avatarUrl,
          rating: avgRating,
          reviews: reviews.length,
          clients: profile.user.coachAthletes.length,
        };
      })
      .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews || b.clients - a.clients);

    return NextResponse.json(coachStats.slice(0, limit).map((c, i) => ({
      ...c,
      rank: i + 1
    })));
  } catch (error) {
    console.error("Leaderboard Coaches error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
