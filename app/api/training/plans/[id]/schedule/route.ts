import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const schedules = await prisma.planSchedule.findMany({
      where: { planId: id },
      orderBy: [
        { dayOfWeek: "asc" },
        { startTime: "asc" }
      ],
    });

    return NextResponse.json(schedules);
  } catch (error) {
    console.error("Plan Schedule GET error:", error);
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
    const { dayOfWeek, startTime, endTime, sessionName, focusArea, notes } = body;

    const schedule = await prisma.planSchedule.create({
      data: {
        planId: id,
        dayOfWeek,
        startTime,
        endTime,
        sessionName,
        focusArea,
        notes,
      },
    });

    return NextResponse.json(schedule);
  } catch (error) {
    console.error("Plan Schedule POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
