import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const plans = await prisma.nutritionPlan.findMany({
      where: { coachId: session.user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(plans);
  } catch (error) {
    console.error("Nutrition Plans GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { title, description, dailyCalories, proteinGrams, carbsGrams, fatGrams, goal } = body;

    const plan = await prisma.nutritionPlan.create({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: {
        coachId: session.user.id,
        title,
        description,
        dailyCalories,
        proteinGrams,
        carbsGrams,
        fatGrams,
        goal,
      } as any,
    });

    return NextResponse.json(plan);
  } catch (error) {
    console.error("Nutrition Plan POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
