import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;
    const { title, description, goal, dailyCalories, proteinGrams, carbsGrams, fatGrams } = await req.json();

    const plan = await (prisma as any).nutritionPlan.update({
      where: { id, coachId: session.user.id },
      data: {
        title,
        description,
        goal,
        dailyCalories,
        proteinGrams,
        carbsGrams,
        fatGrams,
      },
    });

    return NextResponse.json(plan);
  } catch (error) {
    console.error("Nutrition plan PATCH error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const { id } = await params;

    // Block deletion if any client is assigned this plan
    const inUse = await (prisma as any).coachClient.count({ where: { nutritionPlanId: id } });
    if (inUse > 0) {
      return new NextResponse("Plan is assigned to a client and cannot be deleted.", { status: 409 });
    }

    await prisma.nutritionMeal.deleteMany({ where: { nutritionPlanId: id } });
    await (prisma as any).nutritionPlan.delete({ where: { id, coachId: session.user.id } });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Nutrition plan DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
