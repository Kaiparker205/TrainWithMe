import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();

    if (body.type !== "training_plan") {
      return new NextResponse("Invalid file: expected a training_plan export.", { status: 400 });
    }

    const { title, description, exercises = [] } = body;
    if (!title) return new NextResponse("Title is required.", { status: 400 });

    const plan = await prisma.trainingPlan.create({
      data: { title, description: description || null, coachId: session.user.id },
    });

    if (exercises.length > 0) {
      await prisma.planExercise.createMany({
        data: exercises.map((ex: any, i: number) => ({
          planId: plan.id,
          name: ex.name,
          sets: Number(ex.sets) || 1,
          reps: ex.reps ?? null,
          duration: ex.duration ?? null,
          rest: ex.rest ?? null,
          dayOfWeek: ex.dayOfWeek ?? null,
          order: ex.order ?? i + 1,
        })),
      });
    }

    return NextResponse.json(plan);
  } catch (error) {
    console.error("Training plan import error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
