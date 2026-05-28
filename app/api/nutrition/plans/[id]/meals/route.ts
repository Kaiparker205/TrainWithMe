import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const meals = await prisma.nutritionMeal.findMany({
      where: { nutritionPlanId: id },
      orderBy: [
        { dayOfWeek: "asc" },
        { order: "asc" }
      ],
    });

    return NextResponse.json(meals);
  } catch (error) {
    console.error("Nutrition Meals GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { mealName, mealTime, dayOfWeek, calories, proteinGrams, carbsGrams, fatGrams, ingredients, instructions, order } = body;

    const meal = await prisma.nutritionMeal.create({
      data: {
        nutritionPlanId: id,
        name: mealName,
        mealTime,
        dayOfWeek,
        calories,
        protein: proteinGrams,
        carbs: carbsGrams,
        fats: fatGrams,
        ingredients,
        instructions,
        order,
      },
    });

    return NextResponse.json(meal);
  } catch (error) {
    console.error("Nutrition Meal POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
