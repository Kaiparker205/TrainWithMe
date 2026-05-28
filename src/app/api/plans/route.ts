import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const lang = searchParams.get("lang") ?? "eng"; // "eng" | "fr" | "ar"

    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      include: {
        features: { orderBy: { order: "asc" } },
      },
    });

    const localized = plans.map((plan) => ({
      id: plan.id,
      slug: plan.slug,
      name: lang === "ar" ? plan.nameAr : lang === "fr" ? plan.nameFr : plan.nameEng,
      monthlyPriceUsd: plan.monthlyPriceUsd,
      yearlyPriceUsd: plan.yearlyPriceUsd,
      stripeProductId: plan.stripeProductId,
      stripePriceIdMonthly: plan.stripePriceIdMonthly,
      stripePriceIdYearly: plan.stripePriceIdYearly,
      stripeMode: plan.stripeMode,
      isPopular: plan.isPopular,
      order: plan.order,
      link: plan.link,
      cta: lang === "ar" ? plan.ctaAr : lang === "fr" ? plan.ctaFr : plan.ctaEng,
      features: plan.features.map((f) =>
        lang === "ar" ? f.descAr : lang === "fr" ? f.descFr : f.descEng
      ),
    }));

    return NextResponse.json(localized);
  } catch (error) {
    console.error("Plans fetch error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
