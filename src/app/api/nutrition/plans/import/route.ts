import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();

    if (body.type !== "nutrition_plan") {
      return new NextResponse("Invalid file: expected a nutrition_plan export.", { status: 400 });
    }

    const { title, description, meals = [] } = body;
    if (!title) return new NextResponse("Title is required.", { status: 400 });

    const plan = await (prisma as any).nutritionPlan.create({
      data: { title, description: description || null, coachId: session.user.id },
    });

    if (meals.length > 0) {
      await prisma.nutritionMeal.createMany({
        data: meals.map((m: any, i: number) => ({
          nutritionPlanId: plan.id,
          name: m.name,
          mealTime: m.mealTime ?? null,
          calories: m.calories ? Number(m.calories) : null,
          protein: m.protein ? Number(m.protein) : null,
          carbs: m.carbs ? Number(m.carbs) : null,
          fats: m.fats ? Number(m.fats) : null,
          ingredients: m.ingredients ?? null,
          instructions: m.instructions ?? null,
          dayOfWeek: m.dayOfWeek ?? null,
          order: m.order ?? i + 1,
        })),
      });
    }

    return NextResponse.json(plan);
  } catch (error) {
    console.error("Nutrition plan import error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
