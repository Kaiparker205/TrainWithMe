import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const role = await prisma.userRole.findFirst({
    where: { userId: session.user.id, role: { in: ["SUPER_ADMIN", "ADMIN"] } },
  });
  return role ? session.user.id : null;
}

export async function GET(req: Request) {
  try {
    const userId = await requireAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status"); // active | canceled | all

    const subscriptions = await prisma.subscription.findMany({
      where: status && status !== "all" ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
          },
        },
      },
    });

    // Enrich with plan name from Plan table
    const plans = await prisma.plan.findMany({
      select: { stripeProductId: true, nameEng: true, slug: true },
    });
    const planMap = new Map(plans.map((p) => [p.stripeProductId, p]));

    const enriched = subscriptions.map((sub) => {
      const plan = planMap.get(sub.productId);
      return {
        id: sub.id,
        userId: sub.userId,
        userEmail: sub.user.email,
        userName: sub.user.name,
        userImage: sub.user.image,
        status: sub.status,
        planName: plan?.nameEng ?? sub.productId,
        planSlug: plan?.slug ?? null,
        priceId: sub.priceId,
        productId: sub.productId,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
        createdAt: sub.createdAt.toISOString(),
      };
    });

    return NextResponse.json(enriched);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
