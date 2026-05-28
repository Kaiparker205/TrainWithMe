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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireSuperAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const { id } = await params;
    const body = await req.json();
    const { features, ...fields } = body;

    const data: Record<string, unknown> = {};
    if (fields.nameAr !== undefined) data.nameAr = fields.nameAr;
    if (fields.nameFr !== undefined) data.nameFr = fields.nameFr;
    if (fields.nameEng !== undefined) data.nameEng = fields.nameEng;
    if (fields.monthlyPriceUsd !== undefined) data.monthlyPriceUsd = Number(fields.monthlyPriceUsd);
    if (fields.yearlyPriceUsd !== undefined) data.yearlyPriceUsd = Number(fields.yearlyPriceUsd);
    if (fields.stripeProductId !== undefined) data.stripeProductId = fields.stripeProductId || null;
    if (fields.stripePriceIdMonthly !== undefined) data.stripePriceIdMonthly = fields.stripePriceIdMonthly || null;
    if (fields.stripePriceIdYearly !== undefined) data.stripePriceIdYearly = fields.stripePriceIdYearly || null;
    if (fields.stripeMode !== undefined) data.stripeMode = fields.stripeMode;
    if (fields.isPopular !== undefined) data.isPopular = Boolean(fields.isPopular);
    if (fields.isActive !== undefined) data.isActive = Boolean(fields.isActive);
    if (fields.order !== undefined) data.order = Number(fields.order);
    if (fields.link !== undefined) data.link = fields.link;
    if (fields.ctaAr !== undefined) data.ctaAr = fields.ctaAr;
    if (fields.ctaFr !== undefined) data.ctaFr = fields.ctaFr;
    if (fields.ctaEng !== undefined) data.ctaEng = fields.ctaEng;
    if (fields.slug !== undefined) data.slug = fields.slug;

    // If features array is provided, replace all features
    if (Array.isArray(features)) {
      await prisma.planFeature.deleteMany({ where: { planId: id } });
      data.features = {
        create: features.map((f: { descAr: string; descFr: string; descEng: string }, i: number) => ({
          descAr: f.descAr,
          descFr: f.descFr,
          descEng: f.descEng,
          order: i,
        })),
      };
    }

    const plan = await prisma.plan.update({
      where: { id },
      data,
      include: { features: { orderBy: { order: "asc" } } },
    });

    return NextResponse.json(plan);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await requireSuperAdmin();
    if (!userId) return new NextResponse("Forbidden", { status: 403 });

    const { id } = await params;
    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
