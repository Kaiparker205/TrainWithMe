import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    // Finding coaches: users with a coach role
    const coaches = await prisma.userRole.findMany({
      where: { role: "ADMIN" }, // Assuming ADMINs or specific coaches are identified this way
      include: {
        user: {
          include: {
            profile: true,
            reviews: true,
            coachClients: true,
          }
        }
      },
      take: limit,
    });

    // Note: The specific definition of "Top Coach" might need refining
    // For now, sorting by average review rating
    const coachStats = coaches.map(cr => {
      const profile = cr.user.profile;
      const reviews = cr.user.reviews;
      const avgRating = reviews.length > 0 
        ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length 
        : 0;

      return {
        userId: cr.userId,
        name: profile?.name || "Coach",
        avatar: profile?.avatarUrl,
        rating: avgRating,
        reviews: reviews.length,
        clients: cr.user.coachClients.length,
      };
    }).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);

    return NextResponse.json(coachStats.slice(0, limit).map((c, i) => ({
      ...c,
      rank: i + 1
    })));
  } catch (error) {
    console.error("Leaderboard Coaches error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
