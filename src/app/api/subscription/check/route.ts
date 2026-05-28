import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const sub = await prisma.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (!sub) {
      return NextResponse.json({
        subscribed: false,
        product_id: null,
        plan_name: null,
        subscription_end: null,
      });
    }

    const isActive = ["active", "trialing"].includes(sub.status);

    // Look up the plan name from the Plan table by stripeProductId
    const plan = await prisma.plan.findFirst({
      where: { stripeProductId: sub.productId },
      select: { nameEng: true },
    });

    return NextResponse.json({
      subscribed: isActive,
      product_id: sub.productId,
      plan_name: plan?.nameEng ?? sub.productId,
      subscription_end: sub.currentPeriodEnd.toISOString(),
    });
  } catch (error) {
    console.error("Subscription check error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
