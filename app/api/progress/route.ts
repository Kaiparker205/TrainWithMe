import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { updateWorkoutStreak } from "@/lib/streak";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const progress = await prisma.userProgress.findMany({
      where: { userId: session.user.id },
      orderBy: { recordedAt: "desc" },
    });

    return NextResponse.json(progress);
  } catch (error) {
    console.error("Progress GET error:", error);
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
    const { category, value, unit, notes } = body;

    const userId = session.user.id!;
    const entry = await prisma.$transaction(async (tx) => {
      const newEntry = await tx.userProgress.create({
        data: { userId, category, value: parseFloat(value), unit, notes },
      });
      await updateWorkoutStreak(userId, tx);
      return newEntry;
    });

    return NextResponse.json(entry);
  } catch (error) {
    console.error("Progress POST error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
