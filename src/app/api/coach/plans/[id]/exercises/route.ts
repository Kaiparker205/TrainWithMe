import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const exercises = await prisma.planExercise.findMany({
      where: { planId: id },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(exercises);
  } catch (error) {
    console.error("Plan Exercises GET error:", error);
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
    const { name, sets, reps, duration, rest, dayOfWeek, order } = body;

    const exercise = await prisma.planExercise.create({
      data: {
        planId: id,
        name,
        sets,
        reps,
        duration,
        rest,
        dayOfWeek,
        order,
      },
    });

    return NextResponse.json(exercise);
  } catch (error) {
    console.error("Plan Exercise POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
