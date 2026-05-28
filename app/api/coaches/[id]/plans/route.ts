import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const plans = await (prisma as any).trainingPlan.findMany({
      where: { coachId: id },
      include: {
        _count: {
          select: { exercises: true }
        }
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedPlans = plans.map(p => ({
      ...p,
      durationWeeks: 4, // Placeholder for missing schema fields
      category: "fitness", // Placeholder for missing schema fields
      isFree: p.price === 0 || !p.price,
      price: p.price || 0,
    }));

    return NextResponse.json(formattedPlans);
  } catch (error) {
    console.error("Coach plans GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
