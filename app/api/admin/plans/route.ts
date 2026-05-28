import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const role = await prisma.userRole.findFirst({
    where: { userId: session.user.id, role: "SUPER_ADMIN" },
  });
  return role ? session.user.id : null;
}

export async function GET() {
  try {
    const userId = await requireSuperAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const plans = await prisma.plan.findMany({
      orderBy: { order: "asc" },
      include: { features: { orderBy: { order: "asc" } } },
    });

    return NextResponse.json(plans);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await requireSuperAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const body = await req.json();
    const {
      slug, nameAr, nameFr, nameEng,
      monthlyPriceUsd, yearlyPriceUsd,
      stripeProductId, stripePriceIdMonthly, stripePriceIdYearly,
      stripeMode, isPopular, isActive, order,
      link, ctaAr, ctaFr, ctaEng,
      features = [],
    } = body;

    const plan = await prisma.plan.create({
      data: {
        slug, nameAr, nameFr, nameEng,
        monthlyPriceUsd: Number(monthlyPriceUsd) || 0,
        yearlyPriceUsd: Number(yearlyPriceUsd) || 0,
        stripeProductId: stripeProductId || null,
        stripePriceIdMonthly: stripePriceIdMonthly || null,
        stripePriceIdYearly: stripePriceIdYearly || null,
        stripeMode: stripeMode || "subscription",
        isPopular: Boolean(isPopular),
        isActive: isActive !== false,
        order: Number(order) || 0,
        link: link || "/auth",
        ctaAr, ctaFr, ctaEng,
        features: {
          create: features.map((f: { descAr: string; descFr: string; descEng: string }, i: number) => ({
            ...f,
            order: i,
          })),
        },
      },
      include: { features: { orderBy: { order: "asc" } } },
    });

    return NextResponse.json(plan);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
