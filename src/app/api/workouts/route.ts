import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { updateWorkoutStreak } from "@/lib/streak";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const logs = await prisma.workoutLog.findMany({
    where: { userId: session.user.id },
    include: { exercises: { orderBy: { order: "asc" } } },
    orderBy: { loggedAt: "desc" },
    take: 50,
  });

  return NextResponse.json(logs);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { title, notes, exercises, loggedAt } = await req.json();
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });

  const log = await prisma.$transaction(async (tx) => {
    const newLog = await tx.workoutLog.create({
      data: {
        userId: session.user.id,
        title,
        notes: notes || null,
        loggedAt: loggedAt ? new Date(loggedAt) : new Date(),
        exercises: {
          create: (exercises ?? []).map((ex: { name: string; sets?: number; reps?: string; duration?: number; rest?: number }, i: number) => ({
            name: ex.name,
            sets: ex.sets ?? 1,
            reps: ex.reps ?? null,
            duration: ex.duration ?? null,
            rest: ex.rest ?? null,
            order: i,
          })),
        },
      },
      include: { exercises: { orderBy: { order: "asc" } } },
    });

    await updateWorkoutStreak(session.user.id!, tx);

    return newLog;
  });

  return NextResponse.json(log);
}
