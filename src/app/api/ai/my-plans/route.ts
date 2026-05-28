import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const [trainingPlans, nutritionPlans] = await Promise.all([
      prisma.trainingPlan.findMany({
        where: {
          coachId: session.user.id,
          description: { startsWith: "[AI Generated]" },
        },
        include: {
          exercises: { orderBy: { order: "asc" } },
          schedules: { orderBy: { dayOfWeek: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.nutritionPlan.findMany({
        where: {
          coachId: session.user.id,
          description: { startsWith: "[AI Generated]" },
        },
        include: {
          meals: { orderBy: { order: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ trainingPlans, nutritionPlans });
  } catch (error) {
    console.error("My plans GET error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { planId, type } = await req.json();

    if (type === "training") {
      await prisma.trainingPlan.deleteMany({
        where: { id: planId, coachId: session.user.id },
      });
    } else if (type === "nutrition") {
      await prisma.nutritionPlan.deleteMany({
        where: { id: planId, coachId: session.user.id },
      });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("My plans DELETE error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
